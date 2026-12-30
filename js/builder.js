import * as C from './core.js';
const { h, CONDITIONS, MEALS, UNITS, FREQ, KINDS, ALLERGENS } = C;
const app = document.getElementById('app');
const LS = { get(k, d) { try { return JSON.parse(localStorage.getItem('foodplan.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('foodplan.' + k, JSON.stringify(v)); return true; } catch { toast('This browser could not save. Check that private browsing is off.'); return false; } } };
let published, data, tab = 'foods', filter = { q: '', group: '' }, libQ = '', editing = null;
let edits = LS.get('edits', {}), saved = LS.get('saved', []);
const blank = () => ({ label: '', conds: '', allergies: [], date: C.todayStr(), until: C.addDays(C.todayStr(), 30), note: '', items: [] });
let plan = { ...blank(), ...LS.get('current', {}) };
const keep = () => LS.set('current', plan);
const condKeys = () => CONDITIONS.filter(c => plan.conds.includes(c.code)).map(c => c.key);
const foods = () => data.foods.foods, byCode = c => foods().find(f => f.code === c), byId = () => new Map(foods().map(f => [f.id, f]));
function merge() { const m = new Map(published.foods.foods.map(f => [f.code, f])); Object.values(edits).forEach(f => m.set(f.code, f)); data = { config: published.config, foods: { ...published.foods, foods: [...m.values()] } }; }
let tt; function toast(t) { const e = document.getElementById('toast'); if (!e) return; e.textContent = t; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 3500); }
const GROUPS = { cereal: 'Rice and cereals', starchy: 'Yams and starchy foods', leafy: 'Green leaves', vegetable: 'Vegetables', fruit: 'Fruits', pulse: 'Pulses', fish: 'Fish', meat: 'Meat', egg: 'Eggs', dairy: 'Milk foods', coconut: 'Coconut', nut: 'Nuts and seeds', drink: 'Drinks', meal: 'Cooked meals' };
const field = (label, control, hint) => { const id = control.id || (control.id = 'f' + Math.random().toString(36).slice(2, 8)); return h('div', { class: 'field' }, h('label', { for: id }, label), control, hint && h('p', { class: 'quiet' }, hint)); };
const select = (opts, val, on) => { const e = h('select', { onchange: x => on?.(x.target.value) }, opts.map(([v, t]) => h('option', { value: v }, t))); e.value = val ?? ''; return e; };
const toggle = (label, on, fn) => h('button', { type: 'button', class: 'pill', 'aria-pressed': String(!!on), onclick: fn }, label);
const RATE = { suitable: 'Suitable', limit: 'Limit', avoid: 'Avoid' };

function draw() {
  const tabs = [['foods', 'Foods'], ['plan', `Plan (${plan.items.length})`], ['library', 'Library'], ['saved', 'Saved']];
  app.replaceChildren(
    h('header', { class: 'top' }, h('h1', {}, 'Plan builder'), h('nav', { class: 'tabs', 'aria-label': 'Builder' }, tabs.map(([k, t]) => h('button', { type: 'button', 'aria-current': tab === k ? 'page' : null, onclick: () => { tab = k; editing = null; draw(); scrollTo(0, 0); } }, t)))),
    h('div', { class: 'view' }, { foods: viewFoods, plan: viewPlan, library: viewLibrary, saved: viewSaved }[tab]()),
    h('div', { id: 'toast', role: 'status' }));
}

// ---------- foods ----------
function patientBox() {
  const flip = c => { plan.conds = plan.conds.includes(c) ? plan.conds.replace(c, '') : plan.conds + c; keep(); draw(); };
  const al = a => { plan.allergies = plan.allergies.includes(a) ? plan.allergies.filter(x => x !== a) : [...plan.allergies, a]; keep(); draw(); };
  return h('section', { class: 'patient' }, h('h2', {}, 'This patient has'), h('div', { class: 'pills' }, CONDITIONS.map(c => toggle(c.label, plan.conds.includes(c.code), () => flip(c.code)))),
    h('details', { open: plan.allergies.length > 0 }, h('summary', {}, plan.allergies.length ? `Allergies: ${plan.allergies.join(', ')}` : 'Add allergies'), h('div', { class: 'pills' }, ALLERGENS.map(a => toggle(C.words(a), plan.allergies.includes(a), () => al(a))))));
}
function marks(f) {
  const m = byId(), r = C.strictest(f, condKeys(), m), hit = C.allergensIn(f, m).filter(a => plan.allergies.includes(a)), out = [];
  if (hit.length) out.push(h('span', { class: 'tag bad' }, `Allergy: ${hit.join(', ')}`));
  if (r) out.push(h('span', { class: 'tag ' + (r === 'avoid' ? 'bad' : r === 'limit' ? 'mid' : 'ok') }, RATE[r]));
  if (!f.approved_on) out.push(h('span', { class: 'tag' }, 'Not approved'));
  if (!Object.keys(f.steps || {}).length) out.push(h('span', { class: 'tag' }, 'No steps yet'));
  return out;
}
const matches = (f, q) => !q || `${f.name} ${f.si} ${f.si_script || ''}`.toLowerCase().includes(q.toLowerCase().trim());
function foodList(box, list, click) {
  box.replaceChildren(...(list.length ? list.map(f => h('li', {}, h('button', { type: 'button', class: 'food', onclick: () => click(f) }, h('span', { class: 'nm' }, h('strong', {}, f.name), h('span', { class: 'si' }, f.si)), h('span', { class: 'tags' }, marks(f)), plan.items.some(i => i.code === f.code) && tab === 'foods' && h('span', { class: 'in' }, 'In plan')))) : [h('li', { class: 'empty' }, 'No food matches. Try another name, or add it in the Library.')]));
}
function viewFoods() {
  const ul = h('ul', { class: 'foods' });
  const run = () => foodList(ul, foods().filter(f => (!filter.group || f.group === filter.group) && matches(f, filter.q)), openAdd);
  const s = h('input', { type: 'search', placeholder: 'Search foods', 'aria-label': 'Search foods', value: filter.q, oninput: e => { filter.q = e.target.value; run(); } });
  run();
  return [patientBox(), h('div', { class: 'find' }, s, (() => { const e = select([['', 'All groups'], ...Object.entries(GROUPS)], filter.group, v => { filter.group = v; run(); }); e.setAttribute('aria-label', 'Food group'); return e; })()), ul];
}
function openAdd(f, at = -1) {
  const old = at >= 0 ? plan.items[at] : null, m = byId();
  const it = old ? { ...old } : { code: f.code, kind: 0, meal: 2, qty: f.portion.qty, unit: f.portion.unit, freq: 0, prep: f.preps[0] || null, cut: f.cuts[0] || null, group: 0, note: '' };
  const rate = C.strictest(f, condKeys(), m), hit = C.allergensIn(f, m).filter(a => plan.allergies.includes(a)), caut = C.cautionsFor(f, condKeys(), m);
  if (!old && (rate === 'avoid' || hit.length)) it.kind = 2; else if (!old && rate === 'limit') it.kind = 1;
  let meals = new Set(old && it.meal >= 0 ? [it.meal] : []), ok = false;
  const risky = rate === 'avoid' || hit.length > 0;
  const dlg = h('dialog', { class: 'sheet', 'aria-label': f.name });
  const err = h('p', { class: 'warn', role: 'alert' });
  const pic = h('div', { class: 'preview' }), est = h('p', { class: 'quiet' });
  const upd = () => { pic.replaceChildren(it.qty > 0 ? C.portionPicture(it.qty, it.unit) : '', h('strong', {}, it.qty > 0 ? C.portionText(it.qty, it.unit) : 'Enter an amount')); const e = it.qty > 0 && C.estimate(f, it); est.textContent = e?.k ? `About ${range(e.k)} mg potassium in this portion.` : 'Potassium for this portion and cooking type is not known.'; };
  const eat = h('div', {});
  const body = () => {
    eat.replaceChildren(...(it.kind === 2 ? [] : [
      h('fieldset', {}, h('legend', {}, 'Meal'), h('div', { class: 'pills' }, MEALS.map((x, n) => toggle(x, meals.has(n), e => { if (old) { meals = new Set([n]); body(); } else { meals.has(n) ? meals.delete(n) : meals.add(n); e.currentTarget.setAttribute('aria-pressed', String(meals.has(n))); } })))),
      pic, h('div', { class: 'two' }, field('Amount', h('input', { type: 'number', min: '0.01', max: '2000', step: 'any', inputmode: 'decimal', value: it.qty, oninput: e => { it.qty = Number(e.target.value); upd(); } })), field('Measure', select(UNITS.map(u => [u, C.unitLabel(u)]), it.unit, v => { it.unit = v; upd(); }))), est,
      h('div', { class: 'two' }, f.preps.length > 0 && field('Cooking type', select(f.preps.map(p => [p, C.prepLabel(p)]), it.prep, v => { it.prep = v; upd(); })), f.cuts.length > 0 && field('Cut', select(f.cuts.map(p => [p, C.words(p)]), it.cut, v => { it.cut = v; }))),
      h('div', { class: 'two' }, field('How often', select(FREQ.map((x, n) => [n, x]), it.freq, v => { it.freq = Number(v); })), field('Choose-one group', select([[0, 'None'], [1, 'Group A'], [2, 'Group B'], [3, 'Group C'], [4, 'Group D'], [5, 'Group E']], it.group, v => { it.group = Number(v); }), 'Foods in the same meal and group show as “choose only one”.'))]));
    if (it.kind !== 2) upd();
    check.hidden = !(risky && it.kind !== 2);
  };
  const check = h('label', { class: 'check warnbox' }, h('input', { type: 'checkbox', onchange: e => { ok = e.target.checked; } }), 'I have checked this warning and still want to include this food.');
  const kinds = h('div', { class: 'pills', role: 'group', 'aria-label': 'Advice' }, KINDS.map((k, n) => toggle(k, it.kind === n, e => { it.kind = n; [...kinds.children].forEach((b, i) => b.setAttribute('aria-pressed', String(i === n))); body(); })));
  const save = () => {
    if (it.kind !== 2 && !meals.size) { err.textContent = 'Choose at least one meal.'; return; }
    if (it.kind !== 2 && !(it.qty >= 0.01 && it.qty <= 2000)) { err.textContent = 'Enter an amount between 0.01 and 2000.'; return; }
    if (risky && it.kind !== 2 && !ok) { err.textContent = 'Tick the box to confirm you checked the warning, or choose Avoid.'; return; }
    const list = it.kind === 2 ? [{ ...it, meal: -1, group: 0 }] : [...meals].sort().map(n => ({ ...it, meal: n }));
    if (old) plan.items.splice(at, 1, ...list); else plan.items.push(...list);
    keep(); dlg.close(); draw(); toast(`${f.name} ${old ? 'updated' : 'added'}`);
  };
  dlg.append(h('div', { class: 'sheet-h' }, h('div', {}, h('h2', {}, f.name), h('p', { class: 'si' }, f.si)), h('button', { type: 'button', class: 'btn ghost', onclick: () => dlg.close() }, 'Close')),
    h('div', { class: 'sheet-b' }, hit.length > 0 && h('p', { class: 'warnbox' }, `Contains ${hit.join(', ')}. This patient is allergic.`), rate === 'avoid' && h('p', { class: 'warnbox' }, 'Rated “avoid” for this patient’s condition.'), caut.map(x => h('p', { class: 'warnbox' }, x)), f.data_flags?.length > 0 && h('p', { class: 'quiet' }, 'Food tables disagree on this food. Check the potassium value before relying on it.'),
      kinds, eat, field('Note for the patient', h('input', { type: 'text', maxlength: 200, value: it.note, placeholder: 'Optional', oninput: e => { it.note = e.target.value; } })), check, err),
    h('div', { class: 'sheet-f' }, h('button', { type: 'button', class: 'btn', onclick: save }, old ? 'Save changes' : 'Add to plan')));
  dlg.addEventListener('close', () => dlg.remove()); body(); document.body.append(dlg); dlg.showModal();
}
const range = r => { const [a, b] = r.map(x => x < 10 ? Math.round(x * 10) / 10 : Math.round(x)); return a === b ? `${a}` : `${a} to ${b}`; };

// ---------- plan ----------
function totals() {
  const sum = { k: [0, 0], na: [0, 0], cho: [0, 0], kcal: [0, 0] }; let miss = 0, n = 0; const groups = new Map();
  for (const i of plan.items) { if (i.kind === 2) continue; const e = C.estimate(byCode(i.code), i); if (!e || !e.k) { miss++; continue; } n++;
    const key = i.group ? `${i.meal}-${i.group}` : Symbol(); groups.set(key, [...(groups.get(key) || []), e]); }
  for (const g of groups.values()) for (const k in sum) { const v = g.map(e => e[k]).filter(Boolean); if (v.length) { sum[k][0] += Math.min(...v.map(x => x[0])); sum[k][1] += Math.max(...v.map(x => x[1])); } }
  return { sum, miss, n };
}
const line = i => i.kind === 2 ? 'Do not eat' : [C.portionText(i.qty, i.unit), i.prep && C.prepLabel(i.prep), i.cut && C.words(i.cut), FREQ[i.freq], i.group && `Choose-one group ${'ABCDE'[i.group - 1]}`, i.kind === 1 && 'Limit'].filter(Boolean).join(', ');
// Checked on every draw, because allergies and conditions can change after a food is added.
function warnings(i) {
  if (i.kind === 2) return [];
  const f = byCode(i.code), m = byId(), r = C.strictest(f, condKeys(), m), hit = C.allergensIn(f, m).filter(a => plan.allergies.includes(a));
  return [hit.length > 0 && `Contains ${hit.join(', ')}. This patient is allergic.`, r === 'avoid' && 'Rated “avoid” for this patient’s condition.', r === 'limit' && i.kind === 0 && 'Rated “limit” for this patient’s condition, but shown as recommended.', ...new Set(C.cautionsFor(f, condKeys(), m))].filter(Boolean);
}
function viewPlan() {
  plan.items = plan.items.filter(i => byCode(i.code));
  if (!plan.items.length) return h('div', { class: 'empty' }, h('h2', {}, 'This plan has no foods yet'), h('p', {}, 'Choose foods first, or open a saved plan.'), h('button', { type: 'button', class: 'btn', onclick: () => { tab = 'foods'; draw(); } }, 'Choose foods'));
  const row = i => { const at = plan.items.indexOf(i), f = byCode(i.code); return h('li', {}, h('div', {}, h('strong', {}, f.name), h('p', {}, line(i)), i.note && h('p', { class: 'note' }, i.note), warnings(i).map(x => h('p', { class: 'warnbox' }, x))), h('div', { class: 'acts' }, h('button', { type: 'button', class: 'link', onclick: () => openAdd(f, at) }, 'Edit'), h('button', { type: 'button', class: 'link red', onclick: () => { plan.items.splice(at, 1); keep(); draw(); toast(`${f.name} removed`); } }, 'Remove'))); };
  const t = totals(), res = h('div', { class: 'result', 'aria-live': 'polite' });
  const cp = h('input', { type: 'checkbox', checked: plan.tips !== false, onchange: e => { plan.tips = e.target.checked; keep(); res.replaceChildren(); } });
  const pass = h('input', { type: 'text', autocomplete: 'off', placeholder: 'Leave empty for no passcode', oninput: () => res.replaceChildren() });
  const unapproved = plan.items.map(i => published.foods.foods.find(f => f.code === i.code)).filter(f => !f?.approved_on).length;
  const out = () => ({ ...plan, conds: plan.tips !== false ? plan.conds : '' });
  const risky = plan.items.filter(i => warnings(i).length).length, has = [...CONDITIONS.filter(c => plan.conds.includes(c.code)).map(c => c.label), ...plan.allergies.map(a => `${a} allergy`)];
  const until = h('input', { type: 'date', value: plan.until, min: C.todayStr(), onchange: e => { if (e.target.value) { plan.until = e.target.value; keep(); res.replaceChildren(); } } });
  const make = async () => {
    if (pass.value && pass.value.length < 8) { res.replaceChildren(h('p', { class: 'warn' }, 'Use at least 8 characters for the passcode, or leave it empty.')); return; }
    if (plan.until < C.todayStr()) { res.replaceChildren(h('p', { class: 'warn' }, 'Choose an end date from today onwards.')); return; }
    plan.date = C.todayStr(); keep();
    const url = new URL('index.html', location.href).href + await C.toHash(out(), pass.value || null);
    const text = `${unapproved ? 'TEST ONLY. Do not follow this plan.\n' : ''}Your food plan from ${data.config.dietitian_name}. Tap the link to see what to eat, how much and how to cook it.\n${url}`;
    let qr = null; try { const q = qrcode(0, 'L'); q.addData(url); q.make(); const n = q.getModuleCount(), z = Math.max(3, Math.floor(420 / n)), c = h('canvas', { width: (n + 8) * z, height: (n + 8) * z, role: 'img', 'aria-label': 'QR code for this plan' }), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#000'; for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) if (q.isDark(a, b)) x.fillRect((b + 4) * z, (a + 4) * z, z, z); qr = h('details', {}, h('summary', {}, 'Show QR code'), c); } catch { qr = h('p', { class: 'quiet' }, 'This plan is too long for a QR code. Use WhatsApp or copy the link.'); }
    res.replaceChildren(h('a', { class: 'btn', href: 'https://wa.me/?text=' + encodeURIComponent(text), target: '_blank', rel: 'noopener noreferrer' }, unapproved ? 'Send test link by WhatsApp' : 'Send by WhatsApp'),
      h('button', { type: 'button', class: 'btn ghost', onclick: async () => { try { await navigator.clipboard.writeText(url); toast('Link copied'); } catch { prompt('Copy this link', url); } } }, 'Copy link'), h('a', { class: 'btn ghost', href: url, target: '_blank', rel: 'noopener' }, 'Open as patient'), pass.value && h('p', { class: 'quiet' }, 'Tell the patient the passcode by phone or in person, not in the same chat.'), qr);
  };
  return [
    h('section', { class: 'checks' }, h('p', {}, h('strong', {}, 'Checked for: '), has.length ? has.join(', ') : 'no conditions or allergies chosen', ' ', h('button', { type: 'button', class: 'link', onclick: () => { tab = 'foods'; draw(); scrollTo(0, 0); } }, 'Change')), risky > 0 && h('p', { class: 'warnbox', role: 'note' }, `${risky} of ${plan.items.length} items ${risky === 1 ? 'has a warning' : 'have warnings'} for this patient. Check ${risky === 1 ? 'it' : 'them'} below.`)),
    [...MEALS.map((m, n) => [m, plan.items.filter(i => i.kind !== 2 && i.meal === n)]), ['Do not eat', plan.items.filter(i => i.kind === 2)]].filter(x => x[1].length).map(([m, l]) => h('section', { class: 'mealbox' }, h('h2', {}, m), h('ul', {}, l.map(row)))),
    h('section', { class: 'totals' }, h('h2', {}, 'If all of these are eaten in one day'), t.n > 0 && h('dl', {}, [['Potassium', 'k', 'mg'], ['Sodium, before added salt', 'na', 'mg'], ['Carbohydrate', 'cho', 'g'], ['Energy', 'kcal', 'kcal']].map(([a, k, u]) => h('div', {}, h('dt', {}, a), h('dd', {}, `${range(t.sum[k])} ${u}`)))),
      h('p', { class: t.miss ? 'warnbox' : 'quiet' }, t.miss ? `This total is too low: ${t.miss} of ${t.miss + t.n} foods could not be counted, because their portion weight or cooking type has no published value.` : 'These are estimates from food tables. The patient does not see them.')),
    h('section', { class: 'send' }, h('h2', {}, 'Send the plan'),
      field('Message to the patient', h('textarea', { rows: 3, maxlength: 600, value: plan.note, placeholder: 'Do not write the patient’s name or illness here', oninput: e => { plan.note = e.target.value; keep(); res.replaceChildren(); } })),
      field('Plan ends on', until), h('label', { class: 'check' }, cp, h('span', {}, 'Include cooking tips for this patient’s condition', h('span', { class: 'quiet' }, 'The link then carries a one-letter code for each condition.'))), field('Passcode', pass, 'With a passcode, the link cannot be read without it.'),
      unapproved > 0 && h('p', { class: 'warnbox' }, `${unapproved} of ${plan.items.length} items are not approved in the published food list. The patient page will say “Test version. Do not follow this plan.”`),
      risky > 0 && h('p', { class: 'warnbox' }, `${risky} ${risky === 1 ? 'item has an allergy or condition warning' : 'items have allergy or condition warnings'}. Check the list above before you send.`),
      h('div', { class: 'acts wide' }, h('button', { type: 'button', class: 'btn ghost', onclick: () => preview(out()) }, 'Preview'), h('button', { type: 'button', class: 'btn', onclick: make }, 'Create link')), res),
    h('section', { class: 'keepbox' }, h('h2', {}, 'Keep a copy on this device'), field('Name for this plan', h('input', { type: 'text', maxlength: 60, value: plan.label, placeholder: 'For example, Diabetes vegetarian', oninput: e => { plan.label = e.target.value; keep(); } }), 'Only you see this name. It is never put in the link.'),
      h('div', { class: 'acts wide' }, h('button', { type: 'button', class: 'btn ghost', onclick: () => { if (!plan.label.trim()) return toast('Give the plan a name first'); const at = saved.findIndex(s => s.label === plan.label); const c = structuredClone(plan); at >= 0 ? saved.splice(at, 1, c) : saved.unshift(c); if (LS.set('saved', saved)) toast('Plan saved on this device'); } }, 'Save plan'), h('button', { type: 'button', class: 'btn ghost', onclick: () => { if (confirm('Clear this plan and start a new one?')) { plan = blank(); keep(); tab = 'foods'; draw(); } } }, 'Start a new plan')))];
}
function preview(p) { const d = h('dialog', { class: 'sheet tall', 'aria-label': 'Preview' }, h('div', { class: 'sheet-h' }, h('h2', {}, 'What the patient sees'), h('button', { type: 'button', class: 'btn ghost', onclick: () => d.close() }, 'Close')), h('div', { class: 'sheet-b patient' }, C.renderPlan(p, data, { preview: true }))); d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal(); }

// ---------- library ----------
function viewLibrary() {
  if (editing) return editor(editing);
  const ul = h('ul', { class: 'foods' }), run = () => foodList(ul, foods().filter(f => matches(f, libQ)), f => { editing = structuredClone(f); draw(); scrollTo(0, 0); }); run();
  const n = Object.keys(edits).length, done = foods().filter(f => f.approved_on).length;
  return [h('section', {}, h('h2', {}, `${done} of ${foods().length} items approved`), h('p', {}, 'Open a food to check it, write its cooking steps and approve it.'),
    n > 0 && h('div', { class: 'warnbox' }, h('p', {}, `${n} ${n === 1 ? 'change is' : 'changes are'} only on this device. Patients see them after foods.json is replaced on the website.`), h('button', { type: 'button', class: 'btn', onclick: () => { download('foods.json', '{"version":1,"updated":"' + C.todayStr() + '","foods":[\n' + foods().map(f => JSON.stringify(f)).join(',\n') + '\n]}\n'); toast('foods.json downloaded'); } }, 'Download foods.json'), ' ', h('button', { type: 'button', class: 'link red', onclick: () => { if (confirm('Delete all changes on this device that are not published?')) { edits = {}; LS.set('edits', edits); merge(); draw(); } } }, 'Delete these changes')),
    h('button', { type: 'button', class: 'btn ghost', onclick: () => { const code = Math.max(1000, ...foods().map(f => f.code)) + 1; editing = { code, id: 'custom_' + code, kind: 'food', name: '', si: '', si_script: '', group: 'vegetable', raw: 'no', preps: ['curry'], cuts: ['pieces'], portion: { qty: 0.5, unit: 'cup' }, serving: null, nutrients: {}, allergens: [], about: '', choose: '', steps: {}, tips: {}, ratings: Object.fromEntries(CONDITIONS.map(c => [c.key, null])), cautions: {}, data_flags: [], photo: false, approved_by: null, approved_on: null }; draw(); scrollTo(0, 0); } }, 'Add a new food')),
    h('div', { class: 'find' }, h('input', { type: 'search', 'aria-label': 'Search library', placeholder: 'Search the library', value: libQ, oninput: e => { libQ = e.target.value; run(); } })), ul];
}
function download(name, content, type = 'application/json') { const u = URL.createObjectURL(content instanceof Blob ? content : new Blob([content], { type })); const a = h('a', { href: u, download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); }
function editor(f) {
  const text = (k, label, rows) => field(label, h(rows ? 'textarea' : 'input', { rows, value: f[k] || '', maxlength: 600, oninput: e => { f[k] = e.target.value; } }));
  const err = h('p', { class: 'warn', role: 'alert' });
  const stepBox = h('div', {}); const drawSteps = () => stepBox.replaceChildren(...f.preps.map(p => field(`Steps: ${C.prepLabel(p)}`, h('textarea', { rows: 4, value: (f.steps[p] || []).join('\n'), placeholder: 'One step on each line', oninput: e => { const l = e.target.value.split('\n').map(x => x.trim()).filter(Boolean); if (l.length) f.steps[p] = l; else delete f.steps[p]; } })))); drawSteps();
  const multi = (all, key, lab, after) => h('div', { class: 'pills' }, all.map(p => toggle(lab(p), f[key].includes(p), e => { f[key] = f[key].includes(p) ? f[key].filter(x => x !== p) : [...f[key], p]; e.currentTarget.setAttribute('aria-pressed', String(f[key].includes(p))); after?.(); })));
  const photo = h('input', { type: 'file', accept: 'image/*', onchange: async e => { const file = e.target.files[0]; if (!file) return; try { const b = await createImageBitmap(file), z = Math.min(1, 900 / Math.max(b.width, b.height)), c = h('canvas', { width: Math.round(b.width * z), height: Math.round(b.height * z) }); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); c.toBlob(x => { if (x?.type !== 'image/webp') return toast('This browser cannot make the photo file. Use Chrome on Android or a computer.'); download(`${f.id}.webp`, x); f.photo = true; toast('Photo file downloaded. Put it in the photos folder.'); }, 'image/webp', 0.8); } catch { toast('That photo could not be opened. Try a JPG or PNG.'); } } });
  const ap = h('input', { type: 'checkbox', checked: !!f.approved_on });
  const k = Object.entries(f.nutrients || {}).filter(([, v]) => v.k).map(([p, v]) => `${C.prepLabel(p)}: ${range(v.k)} mg`).join('. ');
  return h('section', { class: 'editor' }, h('button', { type: 'button', class: 'link', onclick: () => { editing = null; draw(); } }, 'Back to library'), h('h2', {}, f.name || 'New food'),
    text('name', 'English name'), text('si', 'Sinhala name in English letters'), text('si_script', 'Sinhala name'), field('Group', select(Object.entries(GROUPS), f.group, v => { f.group = v; })),
    h('p', { class: 'quiet' }, k ? `Potassium per 100 g. ${k}.` : 'No potassium value for this food yet.'),
    text('about', 'What it is', 2), text('choose', 'How to choose it', 2),
    h('fieldset', {}, h('legend', {}, 'Cooking types'), multi(C.PREPS, 'preps', C.prepLabel, drawSteps)), stepBox, h('fieldset', {}, h('legend', {}, 'Cuts'), multi(C.CUTS, 'cuts', C.words)),
    field('Can it be eaten raw?', select([['yes', 'Yes'], ['no', 'No, cook first'], ['never', 'Never raw'], ['ready', 'Ready as sold'], ['cook', 'Used in cooking']], f.raw, v => { f.raw = v; })),
    h('fieldset', {}, h('legend', {}, 'Allergens in this food'), multi(ALLERGENS, 'allergens', C.words)),
    CONDITIONS.map(c => h('fieldset', { class: 'cond' }, h('legend', {}, c.label), f.cautions?.[c.key] && h('p', { class: 'warnbox' }, f.cautions[c.key]), field('Rating', select([['', 'Not rated'], ['suitable', 'Suitable'], ['limit', 'Limit'], ['avoid', 'Avoid']], f.ratings[c.key] || '', v => { f.ratings[c.key] = v || null; })), field('Cooking tip', h('textarea', { rows: 2, maxlength: 400, value: f.tips[c.key] || '', oninput: e => { if (e.target.value.trim()) f.tips[c.key] = e.target.value.trim(); else delete f.tips[c.key]; } })))),
    field('Photo', photo, 'The app makes a small file to put in the photos folder. Use your own photos.'),
    h('label', { class: 'check approve' }, ap, h('span', {}, 'I have checked everything on this page and approve it for patients')), err,
    h('button', { type: 'button', class: 'btn', onclick: () => {
      if (!f.name.trim()) { err.textContent = 'Enter an English name.'; return; }
      if (!f.preps.length) { err.textContent = 'Choose at least one cooking type.'; return; }
      if (ap.checked && f.kind === 'food' && CONDITIONS.some(c => !f.ratings[c.key])) { err.textContent = 'Rate the food for all four conditions before you approve it.'; return; }
      if (ap.checked && f.kind === 'dish' && CONDITIONS.some(c => !f.ratings[c.key])) { err.textContent = 'Rate the meal for all four conditions before you approve it.'; return; }
      for (const p of Object.keys(f.steps)) if (!f.preps.includes(p)) delete f.steps[p];
      f.approved_on = ap.checked ? C.todayStr() : null; f.approved_by = ap.checked ? data.config.dietitian_name : null;
      edits[f.code] = f; if (!LS.set('edits', edits)) return; merge(); editing = null; draw(); toast(ap.checked ? `${f.name} approved` : `${f.name} saved, not approved`); } }, 'Save food'));
}

// ---------- saved ----------
function viewSaved() {
  const pw = h('input', { type: 'password', autocomplete: 'new-password' }), file = h('input', { type: 'file', accept: '.json,application/json' });
  const need = () => { if (pw.value.length < 8) { toast('Type a backup password of at least 8 characters'); pw.focus(); return false; } return true; };
  return [h('section', {}, h('h2', {}, 'Saved plans'), saved.length ? h('ul', { class: 'savedl' }, saved.map((s, n) => h('li', {}, h('div', {}, h('strong', {}, s.label), h('p', {}, `${s.items.length} items, made ${C.niceDate(s.date)}`)), h('div', { class: 'acts' }, h('button', { type: 'button', class: 'link', onclick: () => { if (plan.items.length && !confirm('Replace the plan you are working on?')) return; plan = { ...structuredClone(s), date: C.todayStr(), until: C.addDays(C.todayStr(), 30) }; keep(); tab = 'plan'; draw(); } }, 'Open'), h('button', { type: 'button', class: 'link red', onclick: () => { if (confirm(`Delete “${s.label}” from this device?`)) { saved.splice(n, 1); LS.set('saved', saved); draw(); } } }, 'Delete'))))) : h('p', {}, 'Saved plans appear here. Save one as a starting point, such as “Diabetes vegetarian”, and change it for each patient.')),
    h('section', {}, h('h2', {}, 'Backup'), h('p', {}, 'Plans and unpublished food changes are stored only in this browser. Make a backup file so you do not lose them.'), field('Backup password', pw, 'You need the same password to restore. It cannot be recovered.'),
      h('div', { class: 'acts wide' }, h('button', { type: 'button', class: 'btn ghost', onclick: async () => { if (!need()) return; download(`food-plan-backup-${C.todayStr()}.json`, JSON.stringify({ type: 'food-plan-backup', data: await C.lock(JSON.stringify({ saved, edits, plan }), pw.value) })); toast('Backup downloaded'); } }, 'Download backup')),
      field('Restore from a backup file', file), h('button', { type: 'button', class: 'btn ghost', onclick: async () => { if (!file.files[0]) return toast('Choose a backup file first'); if (!need()) return; if ((saved.length || Object.keys(edits).length) && !confirm('Replace the plans and food changes on this device with the backup?')) return;
        try { const o = JSON.parse(await file.files[0].text()); const b = JSON.parse(await C.unlock(o.data, pw.value)); if (!Array.isArray(b.saved) || typeof b.edits !== 'object') throw 0; saved = b.saved; edits = b.edits; plan = { ...blank(), ...b.plan }; LS.set('saved', saved); LS.set('edits', edits); keep(); merge(); draw(); toast('Backup restored'); } catch { toast('The backup did not open. Check the file and password.'); } } }, 'Restore'))];
}
(async () => { try { published = await C.loadData(); } catch { app.replaceChildren(h('p', { class: 'center' }, 'The food list did not load. Check your internet connection, then refresh this page.')); return; } merge(); draw(); })();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
