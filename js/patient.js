import { h, loadData, fromHash, renderPlan, isDraft, todayStr, BASE, MEALS } from './core.js';
import { speak, LANGS } from './i18n.js';
import { check } from './sign.js';
const app = document.getElementById('app'), show = (...n) => app.replaceChildren(...n);
const LS = { get(k) { try { return JSON.parse(localStorage.getItem('foodplan.' + k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem('foodplan.' + k, JSON.stringify(v)); } catch { /* storage is off: the page still works */ } } };
const msg = (t, ...p) => h('div', { class: 'center' }, h('span', { class: 'mark', 'aria-hidden': 'true' }, 'GT'), h('h1', {}, t), p.map(x => x.nodeType ? x : h('p', {}, x)));
let data, plan, trust, lang, planId, tt;

async function start() {
  const hash = location.hash;
  if (!/^#[psx]=./.test(hash)) return show(msg('Open the link from your dietitian', 'Your food plan is inside the link you were sent. Tap that link again to see it.', h('p', {}, h('a', { href: 'builder.html' }, 'I am the dietitian'))));
  try { data = await loadData(); } catch { return show(msg('The food list did not load', 'Check your internet connection, then refresh this page.')); }
  if (hash[1] !== 'x') { let r; try { r = await fromHash(hash); } catch { return show(msg('This link is not complete', 'Part of the link may be missing. Ask your dietitian to send it again.')); } return open(r); }
  const inp = h('input', { type: 'password', id: 'pc', autocomplete: 'off', required: true }), err = h('p', { class: 'warn', role: 'alert' }), b = h('button', { class: 'btn', type: 'submit' }, 'Open plan');
  show(h('form', { class: 'center', onsubmit: async e => {
    e.preventDefault(); b.disabled = true; err.textContent = ''; let r;
    try { r = await fromHash(hash, inp.value); } catch { err.textContent = 'That passcode did not open the plan. Check it and try again.'; b.disabled = false; return; }
    open(r);
  } }, h('span', { class: 'mark', 'aria-hidden': 'true' }, 'GT'), h('h1', {}, 'Enter your passcode'), h('p', {}, 'Your dietitian gave you a passcode for this plan.'), h('label', { for: 'pc' }, 'Passcode'), inp, err, b));
}
async function open(r) {
  trust = await check(r.signed, data.config);
  if (trust === 'bad') return show(msg('Do not follow this plan', `We could not confirm that this plan came from ${data.config.dietitian_name}. It may be old, changed or made by someone else.`, 'Ask your dietitian to send you a new link.'));
  plan = r.plan;
  // A short fingerprint of the link, so today's ticks belong to this plan. The link itself is not stored.
  planId = [...location.hash].reduce((n, c) => (n * 31 + c.charCodeAt(0)) | 0, 7);
  lang = languages().some(l => l[0] === LS.get('lang')) ? LS.get('lang') : languages().some(l => l[0] === plan.lang) ? plan.lang : 'en';
  draw(); scrollTo(0, 0);
}
// Sinhala reaches real patients only after a native reader has checked it.
const languages = () => data.config.sinhala_checked || isDraft(plan, data) || trust === 'off' ? LANGS : LANGS.slice(0, 1);
function draw() {
  const L = speak(lang), langs = languages();
  show(h('div', { class: 'bar' }, langs.length > 1 && h('div', { class: 'langs', role: 'group', 'aria-label': 'Language' }, langs.map(([k, t]) => h('button', { type: 'button', lang: k, 'aria-pressed': String(k === lang), onclick: () => { lang = k; LS.set('lang', k); document.documentElement.lang = k; draw(); } }, t))),
    h('button', { type: 'button', class: 'moon', 'aria-label': 'Light or dark colours', onclick: () => window.FPTheme.toggle() })),
    renderPlan(plan, data, { lang, trust, done: ticks() }),
    h('div', { class: 'tools' }, h('button', { class: 'btn ghost', type: 'button', onclick: shopping }, L.t('Shopping list')), plan.items.some(i => i.kind !== 2) && h('button', { class: 'btn ghost', type: 'button', onclick: reminders }, L.t('Meal reminders')),
      h('button', { class: 'btn ghost', type: 'button', onclick: e => { const on = !LS.get('big'); LS.set('big', on); size(); e.target.textContent = L.t(on ? 'Normal text' : 'Larger text'); } }, L.t(LS.get('big') ? 'Normal text' : 'Larger text')), h('button', { class: 'btn ghost', type: 'button', onclick: () => print() }, L.t('Print or save as PDF'))),
    h('div', { id: 'toast', role: 'status' }));
}
function size() { document.documentElement.classList.toggle('big', !!LS.get('big')); }
function toast(t) { const e = document.getElementById('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 3000); }

// ---------- today's ticks, kept only on this phone ----------
function ticks() {
  const day = todayStr(), s = LS.get('done'), set = new Set(s?.day === day && s.plan === planId ? s.set : []); let bar, text, total, L;
  const upd = () => { const n = Math.min(set.size, total); bar.value = n; text.textContent = L.t('{a} of {b} done today', { a: n, b: total }); };
  return { has: at => set.has(at), flip: at => { set.has(at) ? set.delete(at) : set.add(at); LS.set('done', { day, plan: planId, set: [...set] }); upd(); return set.has(at); },
    meter: (n, l) => { total = n; L = l; bar = h('progress', { max: n, 'aria-label': 'Today' }); text = h('span', { role: 'status' }); upd(); return h('div', { class: 'meter' }, text, bar); } };
}

// ---------- shopping list ----------
function shopping() {
  const L = speak(lang), byId = new Map(data.foods.foods.map(f => [f.id, f])), need = new Map();
  for (const i of plan.items) { if (i.kind === 2) continue; const f = data.foods.foods.find(x => x.code === i.code); if (!f) continue; const parts = (f.ingredients || []).map(x => byId.get(x)).filter(Boolean); (parts.length ? parts : [f]).forEach(x => need.set(x.id, x)); }
  const names = [...need.values()].map(L.name);
  const d = h('dialog', { class: 'sheet', 'aria-label': L.t('Shopping list') }, h('div', { class: 'sheet-h' }, h('h2', {}, L.t('Shopping list')), h('button', { type: 'button', class: 'btn ghost', onclick: () => d.close() }, L.t('Close'))),
    h('div', { class: 'sheet-b' }, h('ul', { class: 'shop' }, names.map(n => h('li', {}, h('label', { class: 'check' }, h('input', { type: 'checkbox' }), h('span', {}, n)))))),
    h('div', { class: 'sheet-f' }, h('button', { type: 'button', class: 'btn', onclick: async () => { const text = `${L.t('Shopping list')}\n${names.map(n => '- ' + n).join('\n')}`; try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); d.close(); toast(L.t('Copied')); } } catch { /* the person closed the share sheet */ } } }, L.t('Copy list'))));
  d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal();
}

// ---------- calendar reminders ----------
function reminders() {
  const L = speak(lang), times = data.config.meal_times || ['07:30', '10:00', '12:30', '16:00', '19:30', '21:30'];
  const used = MEALS.map((_, n) => n).filter(n => plan.items.some(i => i.kind !== 2 && i.meal === n)), from = plan.date > todayStr() ? plan.date : todayStr(), flat = s => s.replace(/[-:]/g, '');
  const ev = used.flatMap(n => ['BEGIN:VEVENT', `UID:food-plan-${planId}-${n}@gt-nutri-life`, `DTSTAMP:${flat(new Date().toISOString().slice(0, 19))}Z`, `DTSTART:${flat(from)}T${flat(times[n])}00`, 'DURATION:PT30M', `RRULE:FREQ=DAILY;UNTIL=${flat(plan.until)}T235959`, `SUMMARY:${L.meal(n)}`, 'TRANSP:TRANSPARENT', 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${L.meal(n)}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT']);
  const u = URL.createObjectURL(new Blob([['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//GT Nutri Life//Food Plan//EN', ...ev, 'END:VCALENDAR', ''].join('\r\n')], { type: 'text/calendar' })), a = h('a', { href: u, download: 'meal-reminders.ics' });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
}
size(); addEventListener('hashchange', start); start();
if ('serviceWorker' in navigator) navigator.serviceWorker.register(BASE + 'sw.js').catch(() => {});
// Open every food before printing so the cooking steps are on paper too.
let closed = [];
addEventListener('beforeprint', () => { closed = [...document.querySelectorAll('.plan details:not([open])')]; closed.forEach(d => { d.open = true; }); });
addEventListener('afterprint', () => { closed.forEach(d => { d.open = false; }); closed = []; });
