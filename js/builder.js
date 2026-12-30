import * as C from './core.js';
import * as K from './sign.js';
import * as P from './presets.js';
import { printSheet } from './sheet.js';
import { LANGS } from './i18n.js';
const { h, CONDITIONS, MEALS, ORDER, UNITS, FREQ, KINDS, ALLERGENS } = C;
const app = document.getElementById('app');
const LS = { get(k, d) { try { return JSON.parse(localStorage.getItem('foodplan.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('foodplan.' + k, JSON.stringify(v)); return true; } catch { toast('This browser could not save. Check that private browsing is off.'); return false; } } };
let published, data, tab = 'foods', filter = { q: '', group: '' }, libQ = '', libTodo = false, editing = null, signer = null, target = null;
const PORTAL = '../Meal-Plan-System/', inPortal = document.documentElement.hasAttribute('data-portal'), MAX = C.MAX_ITEMS, LETTERS = 'ABCDEFGH';
let edits = LS.get('edits', {}), saved = LS.get('saved', []);
const blank = () => ({ label: '', conds: '', allergies: [], date: C.todayStr(), until: C.addDays(C.todayStr(), 30), note: '', items: [], opts: {}, guide: null, person: {}, veg: false, targets: {}, lang: 'en' });
let plan = { ...blank(), ...LS.get('current', {}) };
const keep = () => LS.set('current', plan);
const condKeys = () => CONDITIONS.filter(c => plan.conds.includes(c.code)).map(c => c.key);
const foods = () => data.foods.foods, byCode = c => foods().find(f => f.code === c), byId = () => new Map(foods().map(f => [f.id, f]));
// Foods edited on this device before curries had their own groups take the published group.
const OLD_GROUPS = { meal: 1 };
function merge() { const m = new Map(published.foods.foods.map(f => [f.code, f])); Object.values(edits).forEach(f => m.set(f.code, OLD_GROUPS[f.group] ? { ...f, group: m.get(f.code)?.group || f.group } : f)); data = { config: published.config, foods: { ...published.foods, foods: [...m.values()] } }; }
let tt; function toast(t, undo) { const e = document.getElementById('toast'); if (!e) return; e.replaceChildren(t, undo ? h('button', { type: 'button', onclick: () => { e.classList.remove('on'); undo(); } }, 'Undo') : ''); e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), undo ? 7000 : 3500); }
const GROUPS = { cereal: 'Rice and cereals', starchy: 'Yams and starchy foods', leafy: 'Green leaves', vegetable: 'Vegetables', fruit: 'Fruits', pulse: 'Pulses', fish: 'Fish', meat: 'Meat', egg: 'Eggs', dairy: 'Milk foods', coconut: 'Coconut', nut: 'Nuts and seeds', drink: 'Drinks', pulse_curry: 'Dhal and pulse curries', veg_curry: 'Vegetable curries', protein_curry: 'Fish, meat and egg curries', sambol: 'Mallung, sambol, salad and soup', meal: 'Other cooked meals' };
const meaty = f => f && (f.group === 'meat' || f.group === 'fish' || (f.ingredients || []).some(i => meaty(byId().get(i))));
const field = (label, control, hint) => { const id = control.id || (control.id = 'f' + Math.random().toString(36).slice(2, 8)); return h('div', { class: 'field' }, h('label', { for: id }, label), control, hint && h('p', { class: 'quiet' }, hint)); };
const select = (opts, val, on) => { const e = h('select', { onchange: x => on?.(x.target.value) }, opts.map(([v, t]) => h('option', { value: v }, t))); e.value = val ?? ''; return e; };
const toggle = (label, on, fn) => h('button', { type: 'button', class: 'pill', 'aria-pressed': String(!!on), onclick: fn }, label);
const RATE = { suitable: 'Suitable', limit: 'Limit', avoid: 'Avoid' };

function draw() {
  const tabs = [['foods', 'Foods'], ['plan', `Plan (${plan.items.length || Object.values(plan.opts).flat().length})`], ['library', 'Library'], ['saved', 'Saved'], ['setup', 'Setup']];
  app.replaceChildren(
    h('header', { class: 'top' }, h('div', { class: 'top-h' }, !inPortal && h('a', { class: 'mark', href: C.BASE + PORTAL, 'aria-label': 'GT Meal Plan System' }, 'GT'), h('h1', {}, 'Food Plan Builder'), !inPortal && h('button', { type: 'button', class: 'moon', 'aria-label': 'Light or dark colours', onclick: () => window.FPTheme.toggle() })), h('nav', { class: 'tabs', 'aria-label': 'Builder' }, tabs.map(([k, t]) => h('button', { type: 'button', 'aria-current': tab === k ? 'page' : null, onclick: () => { tab = k; editing = null; target = null; draw(); scrollTo(0, 0); } }, t)))),
    h('div', { class: 'view v-' + tab }, { foods: viewFoods, plan: viewPlan, library: viewLibrary, saved: viewSaved, setup: viewSetup }[tab]()),
    h('div', { id: 'toast', role: 'status' }));
}

// ---------- foods ----------
function patientBox() {
  const flip = c => { plan.conds = plan.conds.includes(c) ? plan.conds.replace(c, '') : plan.conds + c; keep(); draw(); };
  const al = a => { plan.allergies = plan.allergies.includes(a) ? plan.allergies.filter(x => x !== a) : [...plan.allergies, a]; keep(); draw(); };
  return h('section', { class: 'patient' }, h('h2', {}, 'This patient has'), h('div', { class: 'pills' }, CONDITIONS.map(c => toggle(c.label, plan.conds.includes(c.code), () => flip(c.code)))),
    h('div', { class: 'pills' }, toggle('Vegetarian (no fish or meat)', plan.veg, () => { plan.veg = !plan.veg; keep(); draw(); })),
    h('details', { open: plan.allergies.length > 0 }, h('summary', {}, plan.allergies.length ? `Allergies: ${plan.allergies.join(', ')}` : 'Add allergies'), h('div', { class: 'pills' }, ALLERGENS.map(a => toggle(C.words(a), plan.allergies.includes(a), () => al(a))))));
}
function marks(f) {
  const m = byId(), r = C.strictest(f, condKeys(), m), hit = C.allergensIn(f, m).filter(a => plan.allergies.includes(a)), out = [];
  if (hit.length) out.push(h('span', { class: 'tag bad' }, `Allergy: ${hit.join(', ')}`));
  if (plan.veg && meaty(f)) out.push(h('span', { class: 'tag bad' }, 'Not vegetarian'));
  if (r) out.push(h('span', { class: 'tag ' + (r === 'avoid' ? 'bad' : r === 'limit' ? 'mid' : 'ok') }, RATE[r]));
  if (!f.approved_on) out.push(h('span', { class: 'tag' }, 'Not approved'));
  if (!Object.keys(f.steps || {}).length) out.push(h('span', { class: 'tag' }, 'No steps yet'));
  return out;
}
const matches = (f, q) => !q || `${f.name} ${f.si} ${f.si_script || ''}`.toLowerCase().includes(q.toLowerCase().trim());
function foodList(box, list, click) {
  box.replaceChildren(...(list.length ? list.map(f => h('li', {}, h('button', { type: 'button', class: 'food', onclick: () => click(f) }, h('span', { class: 'thumb' }, C.photo(f) || h('span', { class: 'nopic', 'aria-hidden': 'true' }, f.name[0])), h('span', { class: 'nm' }, h('strong', {}, f.name), h('span', { class: 'si' }, f.si)), h('span', { class: 'tags' }, marks(f)), plan.items.some(i => i.code === f.code) && tab === 'foods' && h('span', { class: 'in' }, 'In plan')))) : [h('li', { class: 'empty' }, 'No food matches. Try another name, or add it in the Library.')]));
}
function viewFoods() {
  const ul = h('ul', { class: 'foods' });
  const run = () => foodList(ul, foods().filter(f => (!filter.group || f.group === filter.group) && matches(f, filter.q)), openAdd);
  const s = h('input', { type: 'search', placeholder: 'Search foods', 'aria-label': 'Search foods', value: filter.q, oninput: e => { filter.q = e.target.value; run(); } });
  run();
  const to = target && h('div', { class: 'state s-ok target' }, h('span', {}, `Adding to ${MEALS[target.meal]}${target.opt ? `, option ${target.opt}` : ''}`), h('button', { type: 'button', class: 'btn', onclick: () => { target = null; tab = 'plan'; draw(); scrollTo(0, 0); } }, 'Back to the plan'));
  return [h('div', { class: 'main' }, to || patientBox(), h('div', { class: 'find' }, s, (() => { const e = select([['', 'All groups'], ...Object.entries(GROUPS)], filter.group, v => { filter.group = v; run(); }); e.setAttribute('aria-label', 'Food group'); return e; })()), ul), sidePlan()];
}
// Shown beside the food list on wide screens.
function sidePlan() {
  const rows = byMeal().map(([m, l]) => h('div', {}, h('h3', {}, m), h('ul', {}, l.map(i => h('li', {}, byCode(i.code)?.name || 'Unknown food', i.kind !== 2 && h('span', { class: 'quiet' }, C.portionText(i.qty, i.unit)))))));
  return h('aside', { class: 'side', 'aria-label': 'Current plan' }, h('h2', {}, 'Current plan'), rows.length ? rows : h('p', { class: 'quiet' }, 'Foods you choose appear here.'), plan.items.length > 0 && h('button', { type: 'button', class: 'btn', onclick: () => { tab = 'plan'; draw(); scrollTo(0, 0); } }, 'Review and send'));
}
const byMeal = () => [...ORDER.map(n => [MEALS[n], plan.items.filter(i => i.kind !== 2 && i.meal === n), n]), ['Do not eat', plan.items.filter(i => i.kind === 2), -1]].filter(x => x[1].length);
function openAdd(f, at = -1) {
  const old = at >= 0 ? plan.items[at] : null, m = byId();
  const it = old ? { ...old } : { code: f.code, kind: 0, meal: 2, qty: f.portion.qty, unit: f.portion.unit, freq: 0, prep: f.preps[0] || null, cut: f.cuts[0] || null, group: 0, note: '', opt: target?.opt || 0 };
  const rate = C.strictest(f, condKeys(), m), hit = C.allergensIn(f, m).filter(a => plan.allergies.includes(a)), caut = C.cautionsFor(f, condKeys(), m);
  if (!old && (rate === 'avoid' || hit.length)) it.kind = 2; else if (!old && rate === 'limit') it.kind = 1;
  let meals = new Set(old && it.meal >= 0 ? [it.meal] : !old && target ? [target.meal] : []), ok = false;
  const risky = rate === 'avoid' || hit.length > 0 || (plan.veg && meaty(f));
  const dlg = h('dialog', { class: 'sheet', 'aria-label': f.name });
  const err = h('p', { class: 'warn', role: 'alert' });
  const pic = h('div', { class: 'preview' }), est = h('p', { class: 'quiet' });
  const upd = () => { pic.replaceChildren(it.qty > 0 ? C.portionPicture(it.qty, it.unit) : '', h('strong', {}, it.qty > 0 ? C.portionText(it.qty, it.unit) : 'Enter an amount')); const e = it.qty > 0 && C.estimate(f, it); est.textContent = e?.k ? `About ${range(e.k)} mg potassium in this portion.` : 'Potassium for this portion and cooking type is not known.'; };
  const eat = h('div', {});
  const optBox = h('div', {}), where = () => { const n = Math.max(0, ...[...meals].map(m => C.optsOf(plan, m).length)); optBox.replaceChildren(n ? field('Option', select([[0, 'With every option'], ...Array.from({ length: n }, (_, k) => [k + 1, `Option ${k + 1}`])], Math.min(it.opt || 0, n), v => { it.opt = Number(v); })) : ''); };
  const body = () => {
    eat.replaceChildren(...(it.kind === 2 ? [] : [
      h('fieldset', {}, h('legend', {}, 'Meal'), h('div', { class: 'pills' }, ORDER.map(n => toggle(MEALS[n], meals.has(n), e => { if (old) { meals = new Set([n]); body(); } else { meals.has(n) ? meals.delete(n) : meals.add(n); e.currentTarget.setAttribute('aria-pressed', String(meals.has(n))); where(); } })))), optBox,
      pic, h('div', { class: 'two' }, field('Amount', h('input', { type: 'number', min: '0.01', max: '2000', step: 'any', inputmode: 'decimal', value: it.qty, oninput: e => { it.qty = Number(e.target.value); upd(); } })), field('Measure', select(UNITS.map(u => [u, C.unitLabel(u)]), it.unit, v => { it.unit = v; upd(); }))), est,
      h('div', { class: 'two' }, f.preps.length > 0 && field('Cooking type', select(f.preps.map(p => [p, C.prepLabel(p)]), it.prep, v => { it.prep = v; upd(); })), f.cuts.length > 0 && field('Cut', select(f.cuts.map(p => [p, C.words(p)]), it.cut, v => { it.cut = v; }))),
      h('div', { class: 'two' }, field('How often', select(FREQ.map((x, n) => [n, x]), it.freq, v => { it.freq = Number(v); })), field('Choose-one group', select([[0, 'None'], ...[...LETTERS].map((l, n) => [n + 1, `Group ${l}`])], it.group, v => { it.group = Number(v); }), 'Foods in the same meal and group show as “choose only one”.'))]));
    if (it.kind !== 2) { upd(); where(); }
    check.hidden = !(risky && it.kind !== 2);
  };
  const check = h('label', { class: 'check warnbox' }, h('input', { type: 'checkbox', onchange: e => { ok = e.target.checked; } }), 'I have checked this warning and still want to include this food.');
  const kinds = h('div', { class: 'pills', role: 'group', 'aria-label': 'Advice' }, KINDS.map((k, n) => toggle(k, it.kind === n, e => { it.kind = n; [...kinds.children].forEach((b, i) => b.setAttribute('aria-pressed', String(i === n))); body(); })));
  const save = () => {
    if (it.kind !== 2 && !meals.size) { err.textContent = 'Choose at least one meal.'; return; }
    if (it.kind !== 2 && !(it.qty >= 0.01 && it.qty <= 2000)) { err.textContent = 'Enter an amount between 0.01 and 2000.'; return; }
    if (risky && it.kind !== 2 && !ok) { err.textContent = 'Tick the box to confirm you checked the warning, or choose Avoid.'; return; }
    const list = it.kind === 2 ? [{ ...it, meal: -1, group: 0, opt: 0 }] : [...meals].sort().map(n => ({ ...it, meal: n, opt: it.opt <= C.optsOf(plan, n).length ? it.opt : 0 }));
    if (!old && plan.items.length + list.length > MAX) { err.textContent = `A plan can hold ${MAX} items. Remove some first.`; return; }
    if (old) plan.items.splice(at, 1, ...list); else plan.items.push(...list);
    keep(); dlg.close(); draw(); toast(`${f.name} ${old ? 'updated' : 'added'}`);
  };
  dlg.append(h('div', { class: 'sheet-h' }, h('div', {}, h('h2', {}, f.name), h('p', { class: 'si' }, f.si)), h('button', { type: 'button', class: 'btn ghost', onclick: () => dlg.close() }, 'Close')),
    h('div', { class: 'sheet-b' }, hit.length > 0 && h('p', { class: 'warnbox' }, `Contains ${hit.join(', ')}. This patient is allergic.`), plan.veg && meaty(f) && h('p', { class: 'warnbox' }, 'Contains fish or meat. This patient is vegetarian.'), rate === 'avoid' && h('p', { class: 'warnbox' }, 'Rated “avoid” for this patient’s condition.'), caut.map(x => h('p', { class: 'warnbox' }, x)), f.data_flags?.length > 0 && h('p', { class: 'quiet' }, 'Food tables disagree on this food. Check the potassium value before relying on it.'),
      kinds, eat, field('Note for the patient', h('input', { type: 'text', maxlength: 200, value: it.note, placeholder: 'Optional', oninput: e => { it.note = e.target.value; } })), check, err),
    h('div', { class: 'sheet-f' }, h('button', { type: 'button', class: 'btn', onclick: save }, old ? 'Save changes' : 'Add to plan')));
  dlg.addEventListener('close', () => dlg.remove()); body(); document.body.append(dlg); dlg.showModal();
}
const range = r => { const [a, b] = r.map(x => x < 10 ? Math.round(x * 10) / 10 : Math.round(x)); return a === b ? `${a}` : `${a} to ${b}`; };

// ---------- plan ----------
// The lowest and highest amounts a patient could eat: one option per meal, and the set number of foods from each group.
function totals() {
  const keys = ['k', 'na', 'cho', 'kcal'], zero = () => Object.fromEntries(keys.map(k => [k, [0, 0]])), sum = zero(); let miss = 0, n = 0;
  const count = (list, picks) => { const s = zero(); for (const g of C.grouped(list, picks)) { const e = g.list.map(i => C.estimate(byCode(i.code), i)).filter(x => x?.k), take = Math.min(g.pick || 1, e.length); n += e.length; miss += g.list.length - e.length; for (const k of keys) { const v = e.map(x => x[k]).filter(Boolean), add = (j, f) => { s[k][j] += v.map(x => x[j]).sort(f).slice(0, take).reduce((a, b) => a + b, 0); }; add(0, (a, b) => a - b); add(1, (a, b) => b - a); } } return s; };
  for (const m of C.mealsUsed(plan)) {
    const l = plan.items.filter(i => i.kind !== 2 && i.meal === m), base = count(l.filter(i => !i.opt)), opts = C.optsOf(plan, m).map((o, k) => count(l.filter(i => i.opt === k + 1), o.picks));
    for (const k of keys) { sum[k][0] += base[k][0] + (opts.length ? Math.min(...opts.map(o => o[k][0])) : 0); sum[k][1] += base[k][1] + (opts.length ? Math.max(...opts.map(o => o[k][1])) : 0); }
  }
  return { sum, miss, n };
}
const line = i => i.kind === 2 ? 'Do not eat' : [C.portionText(i.qty, i.unit), i.prep && C.prepLabel(i.prep), i.cut && C.words(i.cut), FREQ[i.freq], i.group > 0 && `Group ${LETTERS[i.group - 1]}`, i.kind === 1 && 'Limit'].filter(Boolean).join(', ');
// Checked on every draw, because allergies and conditions can change after a food is added.
function warnings(i) {
  if (i.kind === 2) return plan.items.some(x => x.code === i.code && x.kind !== 2) ? ['This food is also in a meal. Remove one of them.'] : [];
  const f = byCode(i.code), m = byId(), r = C.strictest(f, condKeys(), m), hit = C.allergensIn(f, m).filter(a => plan.allergies.includes(a));
  return [plan.veg && meaty(f) && 'Contains fish or meat. This patient is vegetarian.', hit.length > 0 && `Contains ${hit.join(', ')}. This patient is allergic.`, r === 'avoid' && 'Rated “avoid” for this patient’s condition.', r === 'limit' && i.kind === 0 && 'Rated “limit” for this patient’s condition, but shown as recommended.', plan.items.some(x => x !== i && x.code === i.code && x.kind !== 2 && x.meal === i.meal && ((x.opt || 0) === (i.opt || 0) || !x.opt || !i.opt)) && 'This food is in this meal twice.', ...new Set(C.cautionsFor(f, condKeys(), m))].filter(Boolean);
}
const snap = () => structuredClone({ items: plan.items, opts: plan.opts, guide: plan.guide }), back = s => () => { Object.assign(plan, s); keep(); draw(); };
/** Adds one option to a meal. Foods that were in the meal without an option become option 1, so nobody eats both. */
function addOption(meal, o, items = []) {
  const list = plan.opts[meal] ??= [], loose = plan.items.filter(i => i.kind !== 2 && i.meal === meal);
  if (!list.length && loose.length) { list.push({ title: '', text: '', prep: '', note: '', picks: '' }); loose.forEach(i => { i.opt = 1; }); }
  if (list.length >= C.MAX_OPTS) return `${MEALS[meal]} already has ${C.MAX_OPTS} options`;
  if (plan.items.length + items.length > MAX) return `A plan can hold ${MAX} foods`;
  list.push({ title: o.title || '', text: o.text || '', prep: o.prep || '', note: o.note || '', picks: o.picks || '' });
  plan.items.push(...items.map(i => ({ ...i, meal, opt: list.length }))); return '';
}
function dropOption(meal, k) {
  plan.items = plan.items.filter(i => i.kind === 2 || i.meal !== meal || i.opt !== k + 1);
  plan.items.forEach(i => { if (i.kind !== 2 && i.meal === meal && i.opt > k + 1) i.opt--; });
  plan.opts[meal].splice(k, 1); if (!plan.opts[meal].length) delete plan.opts[meal];
}
const unfit = f => C.allergensIn(f, byId()).some(a => plan.allergies.includes(a)) || C.strictest(f, condKeys(), byId()) === 'avoid' || (plan.veg && meaty(f));
/** Foods of a ready-made meal for this patient. Foods with an allergy or an "avoid" rating are left out and named in `out`. */
function fit(list) {
  const m = byId(), items = [], out = [];
  for (const [id, qty, unit, group = 0, prep] of list) { const f = m.get(id); if (!f) continue; if (unfit(f)) { out.push(f.name); continue; }
    items.push({ code: f.code, kind: C.strictest(f, condKeys(), m) === 'limit' ? 1 : 0, qty, unit, freq: 0, prep: f.preps.includes(prep) ? prep : f.preps[0] || null, cut: f.cuts[0] || null, group, note: '' }); }
  return { items, out };
}
function addPresets(list, guide) {
  const before = snap(), out = new Set(); let n = 0, err = '';
  for (const p of list) { const x = fit(p.items); x.out.forEach(o => out.add(o)); if (!x.items.length) continue; err = addOption(p.meal, p, x.items); if (err) break; n++; plan.opts[p.meal].at(-1).left = x.out.length ? x.out : undefined; }
  if (guide) plan.guide = P.standardGuide();
  keep(); tab = 'plan'; draw(); toast(err || `${n} ${n === 1 ? 'option' : 'options'} added${out.size ? `. Left out for this patient: ${out.size} ${out.size === 1 ? 'food' : 'foods'}` : ''}`, back(before));
}
function sheet(title, body, foot) { const d = h('dialog', { class: 'sheet', 'aria-label': title }, h('div', { class: 'sheet-h' }, h('h2', {}, title), h('button', { type: 'button', class: 'btn ghost', onclick: () => d.close() }, 'Close')), h('div', { class: 'sheet-b' }, body), foot && h('div', { class: 'sheet-f' }, foot)); d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal(); return d; }
const num = (v, on, attrs = {}) => h('input', { type: 'number', step: 'any', min: 0, inputmode: 'decimal', value: v, ...attrs, oninput: e => on(Number(e.target.value)) });
function riceDialog(meal = 2) {
  const picked = Object.fromEntries(Object.entries(P.RICE).map(([k, r]) => [k, new Set(r.on)])), amount = { ...P.RICE_AMOUNTS }, m = byId(); let pick = 2;
  const part = k => {
    const r = P.RICE[k], all = (r.all ? r.all.map(i => m.get(i)).filter(Boolean) : foods().filter(f => f.group === r.group)).sort((a, b) => picked[k].has(b.id) - picked[k].has(a.id)); [...picked[k]].forEach(id => { if (!m.has(id) || unfit(m.get(id))) picked[k].delete(id); });
    return h('fieldset', { class: 'cond' }, h('legend', {}, r.label), h('div', { class: 'two' }, k in amount && field(`Amount in ${C.unitLabel(r.unit)}`, num(amount[k], v => { amount[k] = v; })), k === 'veg' && field('How many of these to eat', select([1, 2, 3, 4].map(n => [n, String(n)]), pick, v => { pick = Number(v); }))),
      h('div', { class: 'pills' }, all.map(f => { const no = unfit(f), b = toggle(no ? `${f.name} (not for this patient)` : f.name, picked[k].has(f.id), e => { picked[k].has(f.id) ? picked[k].delete(f.id) : picked[k].add(f.id); e.currentTarget.setAttribute('aria-pressed', String(picked[k].has(f.id))); }); b.disabled = no; return b; })));
  };
  const d = sheet('Rice and curry', [h('p', {}, 'Tick the foods the patient may choose from. The patient picks one food from each part.'), field('Meal', select([0, 2, 4].map(n => [n, MEALS[n]]), meal, v => { meal = Number(v); })), Object.keys(P.RICE).map(part)],
    h('button', { type: 'button', class: 'btn', onclick: () => { if (Object.values(amount).some(v => !(v >= 0.01 && v <= 2000))) return toast('Check the amounts'); if (!picked.rice.size) return toast('Choose at least one kind of rice'); d.close(); addPresets([{ meal, ...P.riceAndCurry(Object.fromEntries(Object.entries(picked).map(([k, s]) => [k, [...s]])), amount, pick) }]); } }, 'Add to plan'));
}
function presetDialog(meal) {
  const d = sheet('Ready-made meals', ORDER.filter(n => (meal === undefined || n === meal) && P.PRESETS.some(p => p.meal === n)).map(n => h('section', { class: 'presets' }, h('h3', {}, MEALS[n]), P.PRESETS.filter(p => p.meal === n).map(p => h('button', { type: 'button', class: 'preset', onclick: () => { d.close(); addPresets([p]); } }, h('strong', {}, p.title), h('span', { class: 'quiet' }, (l => l.slice(0, 5).join(', ') + (l.length > 5 ? ` and ${l.length - 5} more` : ''))(p.items.map(i => byId().get(i[0])?.name).filter(Boolean))))))));
}
function optionDialog(meal, k) {
  const old = k === undefined ? null : plan.opts[meal][k], o = { title: '', text: '', prep: '', note: '', picks: '', ...old };
  const area = (key, label, rows, hint) => field(label, h('textarea', { rows, maxlength: C.OPT_TEXT[key], value: o[key], oninput: e => { o[key] = e.target.value; } }), hint);
  const used = old ? [...new Set(plan.items.filter(i => i.kind !== 2 && i.meal === meal && i.opt === k + 1 && i.group).map(i => i.group))].sort().filter(g => plan.items.filter(i => i.kind !== 2 && i.meal === meal && i.opt === k + 1 && i.group === g).length > 1) : [];
  const setPick = (g, v) => { const a = (o.picks || '').padEnd(8, '1').split(''); a[g - 1] = v; o.picks = a.join('').replace(/1+$/, ''); };
  const d = sheet(old ? `${MEALS[meal]}, option ${k + 1}` : `New option for ${MEALS[meal]}`, [field('Name', h('input', { type: 'text', maxlength: C.OPT_TEXT.title, value: o.title, placeholder: 'For example, Rice and curry', oninput: e => { o.title = e.target.value; } })),
    area('text', 'What to eat, in your own words', 4, 'Optional. You can also add foods from the list after you save.'), area('prep', 'How to prepare it', 4), area('note', 'Additional notes', 3),
    used.length > 0 && h('fieldset', {}, h('legend', {}, 'How many foods to choose from each group'), h('div', { class: 'two' }, used.map(g => field(`Group ${LETTERS[g - 1]}`, select([1, 2, 3, 4, 5].map(n => [n, String(n)]), Number(o.picks?.[g - 1]) || 1, v => setPick(g, v))))))],
    h('button', { type: 'button', class: 'btn', onclick: () => { for (const x of ['title', 'text', 'prep', 'note']) o[x] = o[x].trim(); let err = ''; if (old) Object.assign(old, o); else err = addOption(meal, o); if (err) return toast(err); keep(); d.close(); draw(); toast(old ? 'Option saved' : 'Option added'); } }, old ? 'Save changes' : 'Add option'));
}
function copyMeal(from, list) {
  const e = select([['', 'Copy to…'], ...ORDER.map(n => [n, MEALS[n]]).filter(x => x[0] !== from)], '', v => {
    if (v === '') return; const to = Number(v), before = snap(), src = C.optsOf(plan, from);
    if (src.length || C.optsOf(plan, to).length) {
      const every = list.filter(i => !i.opt), sets = src.length ? src.map((o, k) => [o, [...every, ...list.filter(i => i.opt === k + 1)]]) : [[{}, list]];
      let err = ''; for (const [o, l] of sets) if (!err) err = addOption(to, o, structuredClone(l));
      if (err) { Object.assign(plan, before); e.value = ''; return toast(err); }
      keep(); draw(); return toast(`Copied to ${MEALS[to]}`, back(before));
    }
    const add = list.filter(i => !plan.items.some(x => x.code === i.code && x.kind !== 2 && x.meal === to));
    if (plan.items.length + add.length > MAX) { e.value = ''; return toast(`A plan can hold ${MAX} foods`); }
    // A choose-one group in the other meal keeps its own letter, so copied foods take a free one.
    const used = new Set(plan.items.filter(i => i.meal === to).map(i => i.group)), map = {};
    plan.items.push(...add.map(i => ({ ...i, meal: to, group: i.group && (map[i.group] ??= used.has(i.group) ? [1, 2, 3, 4, 5, 6, 7, 8].find(g => !used.has(g) && !Object.values(map).includes(g)) || 0 : i.group) })));
    keep(); draw(); toast(add.length ? `${add.length} copied to ${MEALS[to]}` : `Already in ${MEALS[to]}`, add.length ? back(before) : null);
  });
  e.setAttribute('aria-label', `Copy ${MEALS[from]} to another meal`); e.className = 'copy'; return e;
}
const TARGETS = [['Potassium', 'k', 'mg'], ['Sodium, before added salt', 'na', 'mg'], ['Carbohydrate', 'cho', 'g'], ['Energy', 'kcal', 'kcal']];
function totalRow([name, k, unit], t) {
  const [lo, hi] = t.sum[k], max = plan.targets?.[k], over = max && lo > max, near = max && !over && hi > max;
  return h('div', {}, h('dt', {}, name), h('dd', {}, `${range([lo, hi])} ${unit}`, max && h('span', { class: 'tag ' + (over ? 'bad' : near ? 'mid' : 'ok') }, over ? `Over ${max}` : near ? `May pass ${max}` : `Within ${max}`)));
}
function targetBox() {
  return h('details', { class: 'targets' }, h('summary', {}, 'Set daily limits for this patient'), h('p', { class: 'quiet' }, 'Limits stay on this device. The patient does not see them.'), h('div', { class: 'two' }, TARGETS.map(([n, k, u]) => field(`${n.split(',')[0]} (${u})`, h('input', { type: 'number', min: 0, inputmode: 'numeric', value: plan.targets?.[k] || '', onchange: e => { const v = Number(e.target.value); plan.targets = { ...plan.targets, [k]: v > 0 ? v : undefined }; keep(); draw(); document.querySelector('.targets').open = true; } })))));
}
function viewPlan() {
  plan.items = plan.items.filter(i => byCode(i.code));
  if (!plan.items.length && !C.mealsUsed(plan).length) return h('div', { class: 'empty start' }, h('h2', {}, 'This plan has no foods yet'), h('p', {}, 'Set conditions and allergies in Foods first. Ready-made meals then leave out foods this patient should not eat.'), starters(true));
  const g = plan.guide, row = i => { const at = plan.items.indexOf(i), f = byCode(i.code); return h('li', {}, h('span', { class: 'thumb' }, C.photo(f) || h('span', { class: 'nopic', 'aria-hidden': 'true' }, f.name[0])), h('div', { class: 'grow' }, h('strong', {}, f.name), h('p', {}, line(i)), i.note && h('p', { class: 'note' }, i.note), warnings(i).map(x => h('p', { class: 'warnbox' }, x))), h('div', { class: 'acts' }, h('button', { type: 'button', class: 'link', onclick: () => openAdd(f, at) }, 'Edit'), h('button', { type: 'button', class: 'link red', onclick: () => { const [gone] = plan.items.splice(at, 1); keep(); draw(); toast(`${f.name} removed`, () => { plan.items.splice(at, 0, gone); keep(); draw(); }); } }, 'Remove'))); };
  const t = totals(), res = h('div', { class: 'result', 'aria-live': 'polite' });
  const cp = h('input', { type: 'checkbox', checked: plan.tips !== false, onchange: e => { plan.tips = e.target.checked; keep(); res.replaceChildren(); } });
  const pass = h('input', { type: 'text', autocomplete: 'off', placeholder: 'Leave empty for no passcode', oninput: () => res.replaceChildren() });
  const unapproved = plan.items.map(i => published.foods.foods.find(f => f.code === i.code)).filter(f => !f?.approved_on).length;
  const signed = published.config.signing_keys?.length > 0, test = unapproved || !signed;
  const out = () => ({ ...plan, lang: LANGS.some(l => l[0] === plan.lang) ? plan.lang : 'en', conds: plan.tips !== false ? plan.conds : '' });
  const risky = plan.items.filter(i => warnings(i).length).length, has = [...CONDITIONS.filter(c => plan.conds.includes(c.code)).map(c => c.label), ...plan.allergies.map(a => `${a} allergy`)];
  const until = h('input', { type: 'date', value: plan.until, min: C.todayStr(), onchange: e => { if (e.target.value) { plan.until = e.target.value; keep(); res.replaceChildren(); } } });
  const make = async () => {
    if (pass.value && pass.value.length < 8) { res.replaceChildren(h('p', { class: 'warn' }, 'Use at least 8 characters for the passcode, or leave it empty.')); return; }
    if (plan.until < C.todayStr()) { res.replaceChildren(h('p', { class: 'warn' }, 'Choose an end date from today onwards.')); return; }
    const pl = plan.guide?.plate; if (pl && pl[1] + pl[2] + pl[3] !== 100) { res.replaceChildren(h('p', { class: 'warn' }, 'The plate in the guidelines must add up to 100%.')); return; }
    if (plan.items.length > MAX) { res.replaceChildren(h('p', { class: 'warn' }, `A plan can hold ${MAX} items. Remove ${plan.items.length - MAX}.`)); return; }
    const keysLive = published.config.signing_keys?.length > 0;
    if (keysLive && !K.published(signer, published.config)) { res.replaceChildren(h('p', { class: 'warnbox' }, 'This device does not have the practice’s signing key, so patients’ phones would refuse the plan. Restore the key file first.'), h('button', { type: 'button', class: 'btn', onclick: () => { tab = 'setup'; draw(); scrollTo(0, 0); } }, 'Open Setup')); return; }
    plan.date = C.todayStr(); keep();
    const url = C.BASE + await C.toHash(out(), pass.value || null, keysLive ? t => K.sign(t, signer) : null);
    const text = `${test ? 'TEST ONLY. Do not follow this plan.\n' : ''}Your food plan from ${data.config.dietitian_name}. Tap the link to see what to eat, how much and how to cook it.\n${url}`;
    let qr = null; try { await qrLib(); const q = window.qrcode(0, 'L'); q.addData(url); q.make(); const n = q.getModuleCount(), z = Math.max(3, Math.floor(420 / n)), c = h('canvas', { width: (n + 8) * z, height: (n + 8) * z, role: 'img', 'aria-label': 'QR code for this plan' }), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#000'; for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) if (q.isDark(a, b)) x.fillRect((b + 4) * z, (a + 4) * z, z, z); qr = h('details', {}, h('summary', {}, 'Show QR code'), c, h('button', { type: 'button', class: 'btn ghost', onclick: () => c.toBlob(b => download('food-plan-qr.png', b)) }, 'Save QR image')); } catch { qr = h('p', { class: 'quiet' }, 'This plan is too long for a QR code. Use WhatsApp or copy the link.'); }
    res.replaceChildren(...[h('a', { class: 'btn', href: 'https://wa.me/?text=' + encodeURIComponent(text), target: '_blank', rel: 'noopener noreferrer' }, test ? 'Send test link by WhatsApp' : 'Send by WhatsApp'),
      h('button', { type: 'button', class: 'btn ghost', onclick: async () => { try { await navigator.clipboard.writeText(url); toast('Link copied'); } catch { prompt('Copy this link', url); } } }, 'Copy link'), h('a', { class: 'btn ghost', href: url, target: '_blank', rel: 'noopener' }, 'Open as patient'), navigator.share && h('button', { type: 'button', class: 'btn ghost', onclick: () => navigator.share({ text }).catch(() => {}) }, 'Share another way'), pass.value && h('p', { class: 'quiet' }, 'Tell the patient the passcode by phone or in person, not in the same chat.'), qr].filter(Boolean));
  };
  return [
    starters(false), personBox(),
    h('section', { class: 'checks' }, h('p', {}, h('strong', {}, 'Checked for: '), has.length ? has.join(', ') : 'no conditions or allergies chosen', ' ', h('button', { type: 'button', class: 'link', onclick: () => { tab = 'foods'; draw(); scrollTo(0, 0); } }, 'Change')), risky > 0 && h('p', { class: 'warnbox', role: 'note' }, `${risky} of ${plan.items.length} items ${risky === 1 ? 'has a warning' : 'have warnings'} for this patient. Check ${risky === 1 ? 'it' : 'them'} below.`)),
    ORDER.filter(n => C.mealsUsed(plan).includes(n)).map(n => mealBox(n, plan.items.filter(i => i.kind !== 2 && i.meal === n), row)),
    h('section', { class: 'addmeal' }, field('Add another option', select([['', 'Choose a meal'], ...ORDER.map(n => [n, MEALS[n]])], '', v => { if (v !== '') optionDialog(Number(v)); }), 'Write a meal in your own words, or add foods to it.')),
    plan.items.some(i => i.kind === 2) && h('section', { class: 'mealbox' }, h('div', { class: 'mealbox-h' }, h('h2', {}, 'Do not eat')), h('ul', {}, plan.items.filter(i => i.kind === 2).map(row))),
    guideBox(),
    h('section', { class: 'totals' }, h('h2', {}, Object.keys(plan.opts).length ? 'What one day adds up to' : 'If all of these are eaten in one day'), t.n > 0 && h('dl', {}, TARGETS.map(x => totalRow(x, t))),
      h('p', { class: t.miss ? 'warnbox' : 'quiet' }, t.miss ? `This total is too low: ${t.miss} of ${t.miss + t.n} foods could not be counted, because their portion weight or cooking type has no published value.` : 'These are estimates from food tables. The patient does not see them.'), targetBox()),
    h('section', { class: 'send' }, h('h2', {}, 'Send the plan'),
      field('Message to the patient', h('textarea', { rows: 3, maxlength: 600, value: plan.note, placeholder: 'Do not write the patient’s name or illness here', oninput: e => { plan.note = e.target.value; keep(); res.replaceChildren(); } })),
      h('div', { class: 'two' }, field('Plan ends on', until), field('Language it opens in', select(LANGS, plan.lang || 'en', v => { plan.lang = v; keep(); res.replaceChildren(); }))), plan.lang === 'si' && !data.config.sinhala_checked && h('p', { class: 'quiet' }, 'Sinhala shows only on test plans until a native reader has checked it. See Setup.'), h('label', { class: 'check' }, cp, h('span', {}, 'Include cooking tips for this patient’s condition', h('span', { class: 'quiet' }, 'The link then carries a one-letter code for each condition.'))), field('Passcode', pass, 'With a passcode, the link cannot be read without it.'),
      !signed && h('p', { class: 'warnbox' }, 'Plans are not signed yet, so patients see “Test version”. Create the signing key in Setup.'),
      unapproved > 0 && h('p', { class: 'warnbox' }, `${unapproved} of ${plan.items.length} items are not approved in the published food list. The patient page will say “Test version. Do not follow this plan.”`),
      risky > 0 && h('p', { class: 'warnbox' }, `${risky} ${risky === 1 ? 'item has an allergy or condition warning' : 'items have allergy or condition warnings'}. Check the list above before you send.`),
      h('div', { class: 'acts wide' }, h('button', { type: 'button', class: 'btn ghost', onclick: () => preview(out()) }, 'Preview'), h('button', { type: 'button', class: 'btn ghost', onclick: () => print() }, 'Print or save as PDF'), h('button', { type: 'button', class: 'btn', onclick: make }, 'Create link')), res),
    h('section', { class: 'keepbox' }, h('h2', {}, 'Keep a copy on this device'), field('Name for this plan', h('input', { type: 'text', maxlength: 60, value: plan.label, placeholder: 'For example, Diabetes vegetarian', oninput: e => { plan.label = e.target.value; keep(); } }), 'Only you see this name. It is never put in the link.'),
      h('div', { class: 'acts wide' }, h('button', { type: 'button', class: 'btn ghost', onclick: () => { if (!plan.label.trim()) return toast('Give the plan a name first'); const at = saved.findIndex(s => s.label === plan.label); const c = { ...structuredClone(plan), person: {} }; at >= 0 ? saved.splice(at, 1, c) : saved.unshift(c); if (LS.set('saved', saved)) toast('Plan saved without the patient’s details'); } }, 'Save plan'), h('button', { type: 'button', class: 'btn ghost', onclick: () => { if (confirm('Clear this plan and start a new one?')) { plan = blank(); keep(); tab = 'foods'; draw(); } } }, 'Start a new plan')))];
}
const has = o => o && Object.values(o).some(Boolean);
function starters(empty) {
  const full = () => { if (plan.items.length || C.mealsUsed(plan).length) { if (!confirm('Replace the meals and guidelines in this plan with the standard plan? Foods to avoid stay.')) return; } const keepNo = plan.items.filter(i => i.kind === 2); plan.items = keepNo; plan.opts = {}; addPresets(P.PRESETS, true); };
  const file = h('input', { type: 'file', accept: '.json,application/json', onchange: async () => { const f = file.files[0]; if (!f) return; let x; try { x = P.fromGenerator(JSON.parse(await f.text())); } catch { return toast('That file is not a meal plan from the Meal Plan Generator'); }
    if (C.mealsUsed(plan).length && !confirm('Replace the meals and guidelines in this plan with the ones in the file?')) return;
    const before = { ...snap(), person: plan.person }; Object.assign(plan, { items: plan.items.filter(i => i.kind === 2), opts: x.opts, guide: x.guide, person: x.patient }); keep(); draw(); toast(x.cut ? `Opened. ${x.cut} ${x.cut === 1 ? 'text was' : 'texts were'} too long and cut, so check them` : 'Meal plan opened', back(before)); } });
  return h('section', { class: 'starters' }, !empty && h('h2', {}, 'Add meals'), h('div', { class: 'acts wide' }, h('button', { type: 'button', class: 'btn', onclick: () => riceDialog() }, 'Rice and curry'), h('button', { type: 'button', class: 'btn ghost', onclick: () => presetDialog() }, 'Ready-made meals'), h('button', { type: 'button', class: 'btn ghost', onclick: full }, 'Full standard plan'), h('button', { type: 'button', class: 'btn ghost', onclick: () => { tab = 'foods'; draw(); scrollTo(0, 0); } }, 'Choose foods')),
    h('details', { class: 'fold' }, h('summary', {}, 'Open a file from the Meal Plan Generator'), field('Meal plan file (.json)', file, 'The file is read on this device only. Its patient details are used for the printed plan and never put in a link.')));
}
function personBox() {
  const p = plan.person ??= {}, bmi = h('p', { class: 'quiet' }), sum = h('summary', {}), upd = () => { const v = p.weight / (p.height / 100) ** 2; bmi.textContent = v > 5 && v < 100 ? `BMI ${v.toFixed(1)}` : 'BMI is worked out from height and weight.'; sum.textContent = p.name ? `Patient on the printed plan: ${p.name}` : 'Add patient details for the printed plan'; };
  const f = (k, label, attrs = {}) => field(label, h('input', { type: 'text', autocomplete: 'off', maxlength: 80, value: p[k] || '', ...attrs, oninput: e => { p[k] = e.target.value.trim(); keep(); upd(); } })), n = { type: 'number', step: 'any', min: 0, inputmode: 'decimal' }; upd();
  return h('details', { class: 'fold person', open: has(p) }, sum, h('p', { class: 'quiet' }, 'These appear only when you print from this device. They are never in the link or in saved plans.'),
    h('div', { class: 'two' }, f('name', 'Patient’s name'), f('regNo', 'Registration number'), f('age', 'Age (years)', n), f('gender', 'Gender', { maxlength: 20 }), f('height', 'Height (cm)', n), f('weight', 'Weight (kg)', n), f('target', 'Target weight (kg)', n), f('next', 'Next visit', { type: 'date' })), bmi, h('button', { type: 'button', class: 'link red', onclick: () => { plan.person = {}; keep(); draw(); } }, 'Clear patient details'));
}
function mealBox(n, list, row) {
  const opts = C.optsOf(plan, n), t = plan.guide?.times?.[n], every = list.filter(i => !i.opt);
  const time = k => h('input', { type: 'time', 'aria-label': `${MEALS[n]} ${k ? 'ends' : 'starts'}`, value: t?.[k] || '', onchange: e => { plan.guide ??= P.newGuide(); const now = plan.guide.times[n] || [e.target.value, e.target.value]; if (!e.target.value) delete plan.guide.times[n]; else { now[k] = e.target.value; if (now[1] < now[0]) now[1 - k] = e.target.value; plan.guide.times[n] = now; } keep(); draw(); } });
  const rows = (l, picks) => C.grouped(l, picks).map(g => g.pick ? h('li', { class: 'grp' }, h('p', {}, `Group ${LETTERS[g.list[0].group - 1]}: choose ${g.pick}`), h('ul', {}, g.list.map(row))) : row(g.list[0]));
  return h('section', { class: 'mealbox' }, h('div', { class: 'mealbox-h' }, h('h2', {}, MEALS[n]), copyMeal(n, list)), h('p', { class: 'times' }, 'From ', time(0), ' to ', time(1)),
    opts.length > 0 && every.length > 0 && h('h3', {}, 'With every option'), h('ul', {}, rows(every)),
    opts.map((o, k) => { const l = list.filter(i => i.opt === k + 1), w = l.filter(i => warnings(i).length).length, id = `${n}-${k}`;
      return h('details', { class: 'optbox', open: openOpts.has(id), ontoggle: e => { e.target.open ? openOpts.add(id) : openOpts.delete(id); } }, h('summary', {}, h('span', {}, h('small', {}, `Option ${k + 1}`), h('strong', {}, o.title || 'No name'), h('span', { class: 'quiet' }, l.length ? `${l.length} ${l.length === 1 ? 'food' : 'foods'}` : o.text ? 'Written meal' : 'Empty'), w > 0 && h('span', { class: 'tag bad' }, `${w} ${w === 1 ? 'warning' : 'warnings'}`)), h('span', { class: 'chev', 'aria-hidden': 'true' })),
        o.left?.length > 0 && h('p', { class: 'warnbox' }, `Left out for this patient: ${o.left.join(', ')}.`), o.text && h('p', { class: 'lines' }, o.text), h('ul', {}, rows(l, o.picks)), o.prep && h('p', { class: 'lines note' }, h('strong', {}, 'How to prepare it: '), o.prep), o.note && h('p', { class: 'lines note' }, h('strong', {}, 'Notes: '), o.note),
        h('div', { class: 'acts wide' }, h('button', { type: 'button', class: 'btn ghost', onclick: () => optionDialog(n, k) }, 'Edit name and notes'), h('button', { type: 'button', class: 'btn ghost', onclick: () => { target = { meal: n, opt: k + 1 }; openOpts.add(id); tab = 'foods'; draw(); scrollTo(0, 0); } }, 'Add a food'), h('button', { type: 'button', class: 'link red', onclick: () => { const s = snap(); dropOption(n, k); keep(); draw(); toast('Option removed', back(s)); } }, 'Remove option'))); }));
}
const openOpts = new Set();
function guideBox() {
  const g = plan.guide, edit = () => { keep(); document.querySelector('.result')?.replaceChildren(); };
  if (!g || !(g.water || g.oil || g.exercise || g.avoid || g.special || g.checks.length || g.plate || g.kcal)) return h('section', { class: 'guidebox' }, h('h2', {}, 'Guidelines'), h('p', {}, 'Water, oil, plate, exercise, foods to avoid and other advice for the patient.'), h('button', { type: 'button', class: 'btn ghost', onclick: () => { plan.guide = { ...P.standardGuide(), times: { ...P.TIMES, ...g?.times } }; keep(); draw(); } }, 'Add the standard guidelines'));
  const area = (k, label, rows) => field(label, h('textarea', { rows, maxlength: 1500, value: g[k], oninput: e => { g[k] = e.target.value; edit(); } })), line1 = (k, label) => field(label, h('input', { type: 'text', maxlength: 200, value: g[k], oninput: e => { g[k] = e.target.value; edit(); } }));
  const err = h('p', { class: 'warn', role: 'status' }), check = () => { const s = g.plate ? g.plate[1] + g.plate[2] + g.plate[3] : 100; err.textContent = s === 100 ? '' : `The plate adds up to ${s}%. It must be 100%.`; }; check();
  return h('section', { class: 'guidebox' }, h('h2', {}, 'Guidelines'), plan.conds.includes('k') && g.water && h('p', { class: 'warnbox' }, 'This patient has kidney disease. Check the water amount, nuts, pulses and exercise advice before you send it.'),
    h('div', { class: 'two' }, field('Energy (kcal a day)', num(g.kcal || '', v => { g.kcal = Math.min(20000, Math.max(0, Math.round(v) || 0)); edit(); }), 'Leave it empty to hide it.'), line1('water', 'Water'), line1('oil', 'Coconut oil'), field('Plate', select([['', 'Do not show'], ['n', 'General plate'], ['d', 'Diabetes plate']], g.plate?.[0] || '', v => { g.plate = v ? [v, ...(v === 'd' ? [50, 25, 25] : [50, 20, 30])] : null; keep(); draw(); }))),
    g.plate && h('div', { class: 'three' }, C.PLATE[g.plate[0]].map((x, i) => field(`${x} (%)`, num(g.plate[i + 1], v => { g.plate[i + 1] = Math.min(100, Math.max(0, Math.round(v) || 0)); check(); edit(); }, { max: 100 })))), err,
    h('fieldset', {}, h('legend', {}, 'Things to remember'), C.CONSIDER.map((x, i) => h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: g.checks.includes(i), onchange: e => { g.checks = e.target.checked ? [...g.checks, i].sort((a, b) => a - b) : g.checks.filter(y => y !== i); edit(); } }), h('span', {}, x)))),
    area('avoid', 'Foods to limit or avoid', 8), area('exercise', 'Exercise', 3), area('special', 'Special instructions', 4), h('button', { type: 'button', class: 'link red', onclick: () => { const s = snap(); plan.guide = { ...P.newGuide(), times: g.times }; keep(); draw(); toast('Guidelines removed', back(s)); } }, 'Remove guidelines'));
}
function preview(p) { const d = h('dialog', { class: 'sheet tall', 'aria-label': 'Preview' }, h('div', { class: 'sheet-h' }, h('h2', {}, 'What the patient sees'), h('button', { type: 'button', class: 'btn ghost', onclick: () => d.close() }, 'Close')), h('div', { class: 'sheet-b patient' }, C.renderPlan(p, data))); d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal(); }

// ---------- library ----------
let qrWait; const qrLib = () => window.qrcode ? Promise.resolve() : qrWait ??= new Promise((ok, no) => { document.head.append(h('script', { src: C.BASE + 'js/vendor-qrcode.js', onload: ok, onerror: no })); });

function viewLibrary() {
  if (editing) return editor(editing);
  const ul = h('ul', { class: 'foods' }), run = () => foodList(ul, foods().filter(f => matches(f, libQ) && (!libTodo || !f.approved_on)), f => { editing = structuredClone(f); draw(); scrollTo(0, 0); }); run();
  const n = Object.keys(edits).length, done = foods().filter(f => f.approved_on).length;
  return [h('section', {}, h('h2', {}, `${done} of ${foods().length} items approved`), h('progress', { max: foods().length, value: done, 'aria-label': 'Foods approved' }), h('p', {}, 'Open a food to check it, correct its cooking steps and approve it. All text and steps are drafts until you approve them.'),
    n > 0 && h('div', { class: 'warnbox' }, h('p', {}, `${n} ${n === 1 ? 'change is' : 'changes are'} only on this device. Patients see them after foods.json is replaced on the website.`), h('button', { type: 'button', class: 'btn', onclick: () => { download('foods.json', '{"version":1,"updated":"' + C.todayStr() + '","foods":[\n' + foods().map(f => JSON.stringify(f)).join(',\n') + '\n]}\n'); toast('foods.json downloaded'); } }, 'Download foods.json'), ' ', h('button', { type: 'button', class: 'link red', onclick: () => { if (confirm('Delete all changes on this device that are not published?')) { edits = {}; LS.set('edits', edits); merge(); draw(); } } }, 'Delete these changes')),
    h('button', { type: 'button', class: 'btn ghost', onclick: () => { const code = Math.max(1000, ...foods().map(f => f.code)) + 1; editing = { code, id: 'custom_' + code, kind: 'food', name: '', si: '', si_script: '', group: 'vegetable', raw: 'no', preps: ['curry'], cuts: ['pieces'], portion: { qty: 0.5, unit: 'cup' }, serving: null, nutrients: {}, allergens: [], about: '', choose: '', steps: {}, tips: {}, ratings: Object.fromEntries(CONDITIONS.map(c => [c.key, null])), cautions: {}, data_flags: [], photo: false, approved_by: null, approved_on: null }; draw(); scrollTo(0, 0); } }, 'Add a new food')),
    h('div', { class: 'find' }, h('input', { type: 'search', 'aria-label': 'Search library', placeholder: 'Search the library', value: libQ, oninput: e => { libQ = e.target.value; run(); } }), toggle('Not approved only', libTodo, e => { libTodo = !libTodo; e.currentTarget.setAttribute('aria-pressed', String(libTodo)); run(); })), ul];
}
function download(name, content, type = 'application/json') { const u = URL.createObjectURL(content instanceof Blob ? content : new Blob([content], { type })); const a = h('a', { href: u, download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); }
function editor(f) {
  const text = (k, label, rows) => field(label, h(rows ? 'textarea' : 'input', { rows, value: f[k] || '', maxlength: 600, oninput: e => { f[k] = e.target.value; } }));
  const err = h('p', { class: 'warn', role: 'alert' });
  const stepBox = h('div', {}); const drawSteps = () => stepBox.replaceChildren(...f.preps.map(p => field(`Steps: ${C.prepLabel(p)}`, h('textarea', { rows: 4, value: (f.steps[p] || []).join('\n'), placeholder: 'One step on each line', oninput: e => { const l = e.target.value.split('\n').map(x => x.trim()).filter(Boolean); if (l.length) f.steps[p] = l; else delete f.steps[p]; } })))); drawSteps();
  const multi = (all, key, lab, after) => h('div', { class: 'pills' }, all.map(p => toggle(lab(p), f[key].includes(p), e => { f[key] = f[key].includes(p) ? f[key].filter(x => x !== p) : [...f[key], p]; e.currentTarget.setAttribute('aria-pressed', String(f[key].includes(p))); after?.(); })));
  const photo = h('input', { type: 'file', accept: 'image/*', onchange: async e => { const file = e.target.files[0]; if (!file) return; try { const b = await createImageBitmap(file), z = Math.min(1, 900 / Math.max(b.width, b.height)), c = h('canvas', { width: Math.round(b.width * z), height: Math.round(b.height * z) }); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); c.toBlob(x => { if (x?.type !== 'image/webp') return toast('This browser cannot make the photo file. Use Chrome on Android or a computer.'); download(`${f.id}.webp`, x); f.photo = true; delete f.credit; toast('Photo file downloaded. Put it in the photos folder.'); }, 'image/webp', 0.8); } catch { toast('That photo could not be opened. Try a JPG or PNG.'); } } });
  const ap = h('input', { type: 'checkbox', checked: !!f.approved_on });
  const k = Object.entries(f.nutrients || {}).filter(([, v]) => v.k).map(([p, v]) => `${C.prepLabel(p)}: ${range(v.k)} mg`).join('. ');
  return h('section', { class: 'editor' }, h('button', { type: 'button', class: 'link', onclick: () => { editing = null; draw(); } }, 'Back to library'), h('h2', {}, f.name || 'New food'), C.photo(f, 'big'), f.credit && h('p', { class: 'quiet' }, `Photo: ${f.credit.by}, ${f.credit.lic}`),
    text('name', 'English name'), text('si', 'Sinhala name in English letters'), text('si_script', 'Sinhala name'), field('Group', select(Object.entries(GROUPS), f.group, v => { f.group = v; })),
    h('p', { class: 'quiet' }, k ? `Potassium per 100 g. ${k}.` : 'No potassium value for this food yet.'),
    text('about', 'What it is', 2), text('choose', 'How to choose it', 2),
    h('fieldset', {}, h('legend', {}, 'Cooking types'), multi(C.PREPS, 'preps', C.prepLabel, drawSteps)), stepBox, h('fieldset', {}, h('legend', {}, 'Cuts'), multi(C.CUTS, 'cuts', C.words)),
    field('Can it be eaten raw?', select([['yes', 'Yes'], ['no', 'No, cook first'], ['never', 'Never raw'], ['ready', 'Ready as sold'], ['cook', 'Used in cooking']], f.raw, v => { f.raw = v; })),
    h('fieldset', {}, h('legend', {}, 'Allergens in this food'), multi(ALLERGENS, 'allergens', C.words)),
    CONDITIONS.map(c => h('fieldset', { class: 'cond' }, h('legend', {}, c.label), f.cautions?.[c.key] && h('p', { class: 'warnbox' }, f.cautions[c.key]), field('Rating', select([['', 'Not rated'], ['suitable', 'Suitable'], ['limit', 'Limit'], ['avoid', 'Avoid']], f.ratings[c.key] || '', v => { f.ratings[c.key] = v || null; })), field('Cooking tip', h('textarea', { rows: 2, maxlength: 400, value: f.tips[c.key] || '', oninput: e => { if (e.target.value.trim()) f.tips[c.key] = e.target.value.trim(); else delete f.tips[c.key]; } })))),
    field('Photo', photo, 'The app makes a small file to put in the photos folder. Use your own photos.'),
    h('label', { class: 'check approve' }, ap, h('span', {}, 'I have checked everything on this page and approve it for patients')), err,
    h('div', { class: 'acts wide' }, h('button', { type: 'button', class: 'btn', onclick: () => save(false) }, 'Save food'), h('button', { type: 'button', class: 'btn ghost', onclick: () => save(true) }, 'Save and open next')));
  function save(next) {
    if (!f.name.trim()) { err.textContent = 'Enter an English name.'; return; }
    if (!f.preps.length) { err.textContent = 'Choose at least one cooking type.'; return; }
    if (ap.checked && CONDITIONS.some(c => !f.ratings[c.key])) { err.textContent = `Rate the ${f.kind === 'dish' ? 'meal' : 'food'} for all four conditions before you approve it.`; return; }
    for (const p of Object.keys(f.steps)) if (!f.preps.includes(p)) delete f.steps[p];
    f.approved_on = ap.checked ? C.todayStr() : null; f.approved_by = ap.checked ? data.config.dietitian_name : null;
    edits[f.code] = f; if (!LS.set('edits', edits)) return; merge();
    const list = foods(), at = list.findIndex(x => x.code === f.code), after = [...list.slice(at + 1), ...list.slice(0, at)].find(x => !x.approved_on);
    editing = next && after ? structuredClone(after) : null; draw(); scrollTo(0, 0); toast(ap.checked ? `${f.name} approved` : `${f.name} saved, not approved`);
  }
}

// ---------- saved ----------
function viewSaved() {
  const pw = h('input', { type: 'password', autocomplete: 'new-password' }), file = h('input', { type: 'file', accept: '.json,application/json' });
  const need = () => { if (pw.value.length < 8) { toast('Type a backup password of at least 8 characters'); pw.focus(); return false; } return true; };
  return [h('section', {}, h('h2', {}, 'Saved plans'), saved.length ? h('ul', { class: 'savedl' }, saved.map((s, n) => h('li', {}, h('div', {}, h('strong', {}, s.label), h('p', {}, `${s.items.length} foods, made ${C.niceDate(s.date)}`)), h('div', { class: 'acts' }, h('button', { type: 'button', class: 'link', onclick: () => { if (plan.items.length && !confirm('Replace the plan you are working on?')) return; plan = { ...blank(), ...structuredClone(s), person: {}, date: C.todayStr(), until: C.addDays(C.todayStr(), 30) }; keep(); tab = 'plan'; draw(); } }, 'Open'), h('button', { type: 'button', class: 'link red', onclick: () => { if (confirm(`Delete “${s.label}” from this device?`)) { saved.splice(n, 1); LS.set('saved', saved); draw(); } } }, 'Delete'))))) : h('p', {}, 'Saved plans appear here. Save one as a starting point, such as “Diabetes vegetarian”, and change it for each patient.')),
    h('section', {}, h('h2', {}, 'Backup'), h('p', {}, 'Plans and unpublished food changes are stored only in this browser. Make a backup file so you do not lose them.'), field('Backup password', pw, 'You need the same password to restore. It cannot be recovered.'),
      h('div', { class: 'acts wide' }, h('button', { type: 'button', class: 'btn ghost', onclick: async () => { if (!need()) return; download(`food-plan-backup-${C.todayStr()}.json`, JSON.stringify({ type: 'food-plan-backup', data: await C.lock(JSON.stringify({ saved, edits, plan: { ...plan, person: {} } }), pw.value) })); toast('Backup downloaded'); } }, 'Download backup')),
      field('Restore from a backup file', file), h('button', { type: 'button', class: 'btn ghost', onclick: async () => { if (!file.files[0]) return toast('Choose a backup file first'); if (!need()) return; if ((saved.length || Object.keys(edits).length) && !confirm('Replace the plans and food changes on this device with the backup?')) return;
        try { const o = JSON.parse(await file.files[0].text()); const b = JSON.parse(await C.unlock(o.data, pw.value)); if (!Array.isArray(b.saved) || typeof b.edits !== 'object') throw 0; saved = b.saved; edits = b.edits; plan = { ...blank(), ...b.plan }; LS.set('saved', saved); LS.set('edits', edits); keep(); merge(); draw(); toast('Backup restored'); } catch { toast('The backup did not open. Check the file and password.'); } } }, 'Restore'))];
}
// ---------- setup ----------
function viewSetup() {
  const cfg = published.config, live = K.published(signer, cfg), any = cfg.signing_keys?.length > 0, changes = LS.get('config', {}), draft = { ...cfg, ...changes };
  const pw = h('input', { type: 'password', autocomplete: 'new-password' }), file = h('input', { type: 'file', accept: '.json,application/json' });
  const long = () => { if (pw.value.length < 12) { toast('Type a key password of at least 12 characters'); pw.focus(); return false; } return true; };
  const set = (k, v) => { draft[k] = changes[k] = v; LS.set('config', changes); };
  const text = (k, label, hint, attrs = {}) => field(label, h('input', { type: 'text', value: draft[k] || '', maxlength: 120, ...attrs, onchange: e => set(k, e.target.value.trim()) }), hint);
  const times = [...(draft.meal_times || ['07:30', '10:00', '12:30', '16:00', '19:30', '21:30'])];
  const state = live ? ['ok', 'Plans from this device are signed. Patients’ phones check the signature.'] : signer ? ['mid', any ? 'The key on this device is not the published one. Restore the practice’s key file, or publish this one with the button below.' : 'The key is on this device but not published yet. Download config.json below and put it on the website.'] : ['bad', any ? 'This device has no signing key. Restore the practice’s key file to send plans from here.' : 'No signing key yet. Anyone who opens the builder could make a plan in the dietitian’s name.'];
  return [h('section', {}, h('h2', {}, 'Signing key'), h('p', { class: 'state s-' + state[0] }, state[1]),
    h('p', {}, 'The key proves that a plan came from the practice. Once it is published, patients’ phones refuse any plan it did not sign. Links you sent before that stop opening, so send those plans again. Keep the key file and its password somewhere safe: they are needed to use another device.'),
    field('Key password', pw, 'At least 12 characters. It protects the key file and cannot be recovered.'),
    h('div', { class: 'acts wide' }, !any && h('button', { type: 'button', class: 'btn', onclick: async () => { if (!long()) return; if (signer && !confirm('Replace the key on this device?')) return; const o = await K.createKey(pw.value); signer = o.rec; download('food-plan-signing-key.json', o.file); draw(); toast('Key made. Keep the downloaded file safe.'); } }, 'Create signing key')),
    field('Restore from a key file', file), h('button', { type: 'button', class: 'btn ghost', onclick: async () => { if (!file.files[0]) return toast('Choose the key file first'); try { signer = await K.restoreKey(await file.files[0].text(), pw.value); draw(); toast('Signing key restored'); } catch { toast('The key did not open. Check the file and password.'); } } }, 'Restore key')),
  h('section', {}, h('h2', {}, 'Practice details'), h('p', { class: 'quiet' }, 'Patients see these after config.json is replaced on the website.'),
    text('dietitian_name', 'Dietitian’s name'), text('dietitian_title', 'Title'), text('registration', 'Registration'), text('whatsapp_number', 'WhatsApp number', 'With the country code, for example 94771234567. Leave it empty to hide the button.', { inputmode: 'tel' }),
    h('fieldset', {}, h('legend', {}, 'Times for meal reminders'), h('div', { class: 'two' }, ORDER.map(n => field(MEALS[n], h('input', { type: 'time', value: times[n] ||= n === 6 ? '06:00' : '19:00', onchange: e => { if (e.target.value) { times[n] = e.target.value; set('meal_times', times); } } }))))),
    h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: !!draft.sinhala_checked, onchange: e => set('sinhala_checked', e.target.checked) }), h('span', {}, 'A native reader has checked the Sinhala', h('span', { class: 'quiet' }, 'Until then, Sinhala shows only on test plans.'))),
    h('div', { class: 'acts wide' }, h('button', { type: 'button', class: 'btn', onclick: () => {
      const num = String(draft.whatsapp_number || '').replace(/\D/g, ''); if (num && !/^[1-9]\d{9,14}$/.test(num)) return toast('Enter the WhatsApp number with its country code, without a leading 0');
      const keys = cfg.signing_keys || [], add = signer && !live && (!any || confirm('Add this device’s key to the published keys? Only do this if it belongs to the practice.')) ? [signer.pub] : [];
      download('config.json', JSON.stringify({ ...draft, whatsapp_number: num, signing_keys: [...keys, ...add] }, null, 2) + '\n'); toast('config.json downloaded. Upload it to the data folder.'); } }, 'Download config.json'))),
  h('section', {}, h('h2', {}, 'How to publish'), h('ol', { class: 'steps' }, h('li', {}, 'Download config.json here, or foods.json from the Library.'), h('li', {}, 'Open the ', h('a', { href: 'https://github.com/GT-Nutri-Life/Food-Plan/upload/main/data', target: '_blank', rel: 'noopener noreferrer' }, 'data folder on GitHub'), ' and drop the file in.'), h('li', {}, 'Choose Commit changes. The website updates after a minute or two.')))];
}
(async () => { signer = await K.loadKey(); try { published = await C.loadData(); } catch { app.replaceChildren(h('p', { class: 'center' }, 'The food list did not load. Check your internet connection, then refresh this page.')); return; } merge(); draw(); })();
if ('serviceWorker' in navigator && !inPortal) navigator.serviceWorker.register(C.BASE + 'sw.js').catch(() => {});
printSheet(() => data && tab === 'plan' && C.mealsUsed(plan).length > 0 && { plan: { ...plan, date: C.todayStr() }, data, patient: plan.person });
