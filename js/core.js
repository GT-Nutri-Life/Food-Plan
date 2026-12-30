// Shared by the patient page and the builder. No network calls except the two JSON files.
import { speak, LANGS } from './i18n.js';
// Everything loads from beside this file, so the builder also works when the portal opens it from another folder.
export const BASE = new URL('../', import.meta.url).href;
// The lists below are part of the link format: only ever ADD to the end, never reorder.
export const MEALS = ['Breakfast', 'Mid-morning', 'Lunch', 'Evening snack', 'Dinner', 'Bedtime', 'Early morning', 'Before dinner'];
// The order in which the meals of a day are shown. This list is not part of the link format.
export const ORDER = [6, 0, 1, 2, 3, 7, 4, 5];
export const UNITS = ['cup', 'glass', 'tbsp', 'tsp', 'g', 'ml', 'piece', 'whole', 'slice', 'matchbox', 'handful'];
export const FREQ = ['Every day', '5 days a week', '4 days a week', '3 days a week', '2 days a week', 'Once a week', 'Once in 2 weeks'];
export const PREPS = ['as_is', 'baked', 'boiled', 'curry', 'deep_fried', 'fried', 'fried_rice', 'grilled', 'juice', 'mallung', 'mashed', 'milk_rice', 'moju_fried', 'omelette', 'pittu', 'plain', 'plain_boiled', 'porridge', 'raw_fruit', 'raw_salad', 'roasted', 'roti', 'sambol', 'sour_curry', 'steamed', 'stewed', 'stir_fried', 'tempered', 'toasted', 'soup', 'drink'];
export const CUTS = ['as_sold', 'chopped', 'cubes', 'finely_chopped', 'finely_sliced', 'flour', 'grated', 'liquid', 'mashed', 'pieces', 'pulp', 'seeds', 'segments', 'shredded', 'sliced', 'split', 'torn', 'whole', 'whole_grain', 'whole_leaf'];
export const CONDITIONS = [
  { key: 'kidney_disease', code: 'k', label: 'Kidney disease' },
  { key: 'diabetes', code: 'd', label: 'Diabetes' },
  { key: 'high_blood_pressure_or_cholesterol', code: 'b', label: 'High blood pressure or cholesterol' },
  { key: 'weight_management', code: 'w', label: 'Weight management' }];
export const ALLERGENS = ['peanut', 'tree nuts', 'sesame', 'milk', 'egg', 'fish', 'wheat', 'coconut', 'shellfish', 'soya'];
export const KINDS = ['Recommended', 'Limit', 'Avoid'];
const PREP_LABEL = { as_is: 'Eat as it is', plain: 'Plain', plain_boiled: 'Boiled, nothing added', raw_fruit: 'Fresh fruit', raw_salad: 'Raw salad', moju_fried: 'Moju (fried)', roti: 'Roti', sour_curry: 'Sour curry', drink: 'To drink' };
export const words = s => { const t = String(s).replace(/_/g, ' '); return t.charAt(0).toUpperCase() + t.slice(1); };
export const prepLabel = p => PREP_LABEL[p] || words(p);
const RAW_RULE = { yes: 'Can be eaten raw. Wash well first.', no: 'Cook before eating.', never: 'Never eat this raw. Raw cassava can release cyanide. Peel it and boil it fully with the lid off.', ready: 'Ready to eat as sold.', cook: 'Use in cooked dishes.' };

export function h(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'class') e.className = v;
    else if (['value', 'checked', 'disabled', 'open', 'selected'].includes(k)) e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(3)) if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(c));
  return e;
}
const NS = 'http://www.w3.org/2000/svg';
function s(tag, a, ...kids) { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); e.append(...kids); return e; }

export async function loadData() {
  const get = async u => { const r = await fetch(BASE + u, { cache: 'no-cache' }); if (!r.ok) throw new Error(u); return r.json(); };
  const [foods, config] = await Promise.all([get('data/foods.json'), get('data/config.json')]);
  return { foods, config };
}

// ---------- portions ----------
const FR = [[0.25, '¼'], [0.33, '⅓'], [0.5, '½'], [0.67, '⅔'], [0.75, '¾']];
export function qtyText(q) {
  const w = Math.floor(q + 0.005), f = q - w;
  if (f < 0.04) return String(w);
  const m = FR.find(x => Math.abs(x[0] - f) < 0.04);
  return m ? (w ? w + ' ' : '') + m[1] : String(Math.round(q * 100) / 100);
}
const UNIT_TEXT = { cup: ['cup', 'cups'], glass: ['glass', 'glasses'], tbsp: ['tablespoon', 'tablespoons'], tsp: ['teaspoon', 'teaspoons'], g: ['g', 'g'], ml: ['ml', 'ml'], piece: ['piece', 'pieces'], whole: ['whole', 'whole'], slice: ['slice', 'slices'], matchbox: ['matchbox-sized piece', 'matchbox-sized pieces'], handful: ['handful', 'handfuls'] };
export const portionText = (q, u) => `${qtyText(q)} ${UNIT_TEXT[u][q > 1 ? 1 : 0]}`;
export const unitLabel = u => ({ cup: 'cups (200 ml)', glass: 'glasses (200 ml)', tbsp: 'tablespoons', tsp: 'teaspoons', g: 'grams', ml: 'millilitres', piece: 'pieces', whole: 'whole', slice: 'slices', matchbox: 'matchbox-sized pieces', handful: 'handfuls' }[u]);

let clip = 0;
function shape(u, f) { // one measure, filled to fraction f, inside a 48 x 48 box
  const id = 'c' + (++clip), g = s('g', {}), line = { class: 'pl' };
  const fill = (d, y0, y1) => { g.append(s('clipPath', { id }, s('path', { d })), s('rect', { x: 0, y: y1 - (y1 - y0) * f, width: 48, height: 48, 'clip-path': `url(#${id})`, class: 'pf' })); };
  if (u === 'cup') { const d = 'M7 13H35V26C35 34 29 38 21 38S7 34 7 26Z'; fill(d, 13, 38); g.append(s('path', { d, ...line }), s('path', { d: 'M35 17H38C42 17 43 20 43 22C43 26 39 28 35 28', ...line }), s('path', { d: 'M5 42H37', ...line })); }
  else if (u === 'glass') { const d = 'M12 6H36L33 42H15Z'; fill(d, 8, 42); g.append(s('path', { d, ...line })); }
  else if (u === 'tbsp' || u === 'tsp') { const r = u === 'tbsp' ? 11 : 7; const cy = 14; g.append(s('ellipse', { cx: 24, cy, rx: r * .82, ry: r, class: f < 0.9 ? 'ph' : 'pf' }), s('ellipse', { cx: 24, cy, rx: r * .82, ry: r, ...line }), s('path', { d: `M24 ${cy + r}V45`, class: 'pl' })); }
  else if (u === 'whole') { const a = Math.min(f, .9999) * 2 * Math.PI, x = 24 + 17 * Math.sin(a), y = 25 - 17 * Math.cos(a); g.append(f > .98 ? s('circle', { cx: 24, cy: 25, r: 17, class: 'pf' }) : s('path', { d: `M24 25V8A17 17 0 ${f > .5 ? 1 : 0} 1 ${x} ${y}Z`, class: 'pf' }), s('circle', { cx: 24, cy: 25, r: 17, ...line }), s('path', { d: 'M24 8C24 5 26 3 29 3', ...line })); }
  else if (u === 'matchbox') { const d = 'M5 18L13 11H43L36 18ZM5 18H36V36H5ZM36 18L43 11V29L36 36'; g.append(s('path', { d: 'M5 18L13 11H43V29L36 36H5Z', class: 'pf' }), s('path', { d, ...line })); }
  else if (u === 'slice') g.append(s('path', { d: 'M5 13H43C43 28 35 38 24 38S5 28 5 13Z', class: 'pf' }), s('path', { d: 'M5 13H43C43 28 35 38 24 38S5 28 5 13Z', ...line }));
  else if (u === 'piece') g.append(s('rect', { x: 9, y: 11, width: 30, height: 26, rx: 5, class: 'pf' }), s('rect', { x: 9, y: 11, width: 30, height: 26, rx: 5, ...line }));
  else g.append(s('path', { d: 'M6 23C10 40 38 40 42 23Z', class: 'pf' }), s('path', { d: 'M12 23A5 5 0 0 1 21 20A5 5 0 0 1 30 19A5 5 0 0 1 37 23', class: 'pf' }), s('path', { d: 'M12 23A5 5 0 0 1 21 20A5 5 0 0 1 30 19A5 5 0 0 1 37 23M6 23C10 40 38 40 42 23Z', ...line }));
  return g;
}
export function portionPicture(q, u) {
  const label = portionText(q, u);
  if (u === 'g' || u === 'ml' || q > 6) {
    const svg = s('svg', { viewBox: '0 0 104 96', role: 'img', 'aria-label': label, class: 'portion' });
    if (u === 'g') svg.append(s('path', { d: 'M22 24H82M52 24V34M20 34H84L92 82H12Z', class: 'pl' }));
    else if (u === 'ml') svg.append(s('path', { d: 'M22 14H82L76 86H28Z', class: 'pl' }));
    const t = s('text', { x: 52, y: 66, 'text-anchor': 'middle', class: 'pt' }); t.textContent = qtyText(q); svg.append(t); return svg;
  }
  const n = Math.max(1, Math.ceil(q - 0.005)), cols = n === 1 ? 1 : n <= 4 ? 2 : 3, rows = Math.ceil(n / cols);
  const svg = s('svg', { viewBox: `0 0 ${cols * 50 + 4} ${Math.max(rows * 50, cols === 1 ? 50 : 50) + 2}`, role: 'img', 'aria-label': label, class: 'portion' });
  for (let i = 0; i < n; i++) { const g = shape(u, Math.min(1, q - i)); g.setAttribute('transform', `translate(${(i % cols) * 50 + 3} ${Math.floor(i / cols) * 50 + 1})`); svg.append(g); }
  return svg;
}

// ---------- safety ----------
const RANK = { suitable: 0, limit: 1, avoid: 2 };
export function strictest(food, condKeys, byId) {
  let r = null;
  const look = f => condKeys.forEach(c => { const v = f.ratings?.[c]; if (v && (r === null || RANK[v] > RANK[r])) r = v; });
  look(food); (food.ingredients || []).forEach(i => byId.get(i) && look(byId.get(i)));
  return r;
}
export function cautionsFor(food, condKeys, byId) {
  return [food, ...(food.ingredients || []).map(i => byId.get(i)).filter(Boolean)].flatMap(f => condKeys.map(c => f.cautions?.[c]).filter(Boolean));
}
export const allergensIn = (food, byId) => [...new Set([...(food.allergens || []), ...(food.ingredients || []).flatMap(i => byId.get(i)?.allergens || [])])];

// Estimates only: null when the amount or the cooking type has no published value.
export function estimate(food, item) {
  const nut = food.nutrients?.[item.prep]; if (!nut) return null;
  let g = item.unit === 'g' ? item.qty : null;
  if (g === null && food.serving && food.serving.unit === item.unit) g = item.qty / food.serving.qty * food.serving.g;
  if (g === null) return null;
  return Object.fromEntries(Object.entries(nut).map(([k, r]) => [k, r.map(v => v * g / 100)]));
}

// ---------- link format ----------
export const b64 = u8 => { let t = ''; for (let i = 0; i < u8.length; i += 8192) t += String.fromCharCode(...u8.subarray(i, i + 8192)); return btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
export const unb64 = t => { if (!/^[\w-]+$/.test(t)) throw new Error('bad link'); return Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)); };
const DAY = 864e5, dayNo = d => Math.round(Date.parse(d + 'T00:00:00Z') / DAY), dayStr = n => new Date(n * DAY).toISOString().slice(0, 10);
export const todayStr = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
export const addDays = (d, n) => dayStr(dayNo(d) + n);
export const niceDate = d => new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

// The practice's usual advice. A link stores only the number of a text here, so never change or reorder one: add a new version to the end.
export const STANDARD = {
  water: ['2 to 3 litres a day'],
  oil: ['2 to 3 teaspoons a day'],
  exercise: ['At least 150 to 300 minutes a week of moderate activity, such as brisk walking, dancing or cycling on level ground, or 75 to 150 minutes a week of vigorous activity, such as running.'],
  avoid: ['1. Sugary foods and drinks: limit as much as possible\nSoft drinks, sweetened fruit juices, energy drinks, cakes, sweets, chocolates, desserts, and tea or coffee with a lot of sugar\n2. Refined carbohydrates: reduce the portion size\nWhite bread, buns, pastries, rolls, biscuits, cookies, other foods made mainly with refined flour, and large portions of white rice\n3. Highly processed foods: avoid\nChips, instant noodles, fast food, processed snacks and fried foods\n4. Foods high in unhealthy fats: limit\nDeep-fried foods, foods that contain trans fat, too much butter or margarine, and frequent fatty processed meats'],
  special: ['Follow the portion sizes strictly.\nEat slowly and mindfully.\nStay consistent rather than perfect.\nAvoid herbal or unknown medicines.']
};
export const GUIDE_TEXTS = Object.keys(STANDARD);
export const CONSIDER = ['Have your three main meals on time in small portions. Do not skip any meal.', 'Eat less salt.', 'Eat fruit rather than drinking fruit juice.', 'Choose small fish such as herrings (salaya), hurulla, salmon, handella and sprats.', 'Add garlic often when you cook.', 'Watch for changes in your weight.', 'Have 2 to 3 healthy snacks as well as the 3 main meals.', 'Avoid cooking with a lot of oil. Bake, grill or microwave instead.', 'Exercise regularly for about 45 minutes: brisk walking, jogging, swimming or cycling.', 'Manage stress. It can affect your blood sugar level.', 'Sleep well. Lack of sleep can increase insulin resistance.'];
export const PLATE = { n: ['Carbohydrate', 'Protein', 'Fat'], d: ['Non-starchy vegetables', 'Protein', 'Carbohydrate'] };
export const optsOf = (plan, meal) => plan.opts?.[meal] || [];
/** Meals that hold a food or a written option, in the order of the day. */
export const mealsUsed = plan => ORDER.filter(n => optsOf(plan, n).length || plan.items.some(i => i.kind !== 2 && i.meal === n));
export const MAX_ITEMS = 250, MAX_OPTS = 9, OPT_TEXT = { title: 120, text: 1500, prep: 1000, note: 600 };
const mins = t => { const [a, b] = t.split(':').map(Number); return a * 60 + b; }, clock = n => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;

export function pack(plan) {
  const g = plan.guide, opts = ORDER.flatMap(n => optsOf(plan, n).map(o => [n, o.title || '', o.text || '', o.prep || '', o.note || '', o.picks || ''])), v2 = opts.length > 0 || !!g || plan.items.length > 80;
  const items = plan.items.map(i => { const a = [i.code, i.kind, i.meal ?? -1, Math.round(i.qty * 100), UNITS.indexOf(i.unit), i.freq, PREPS.indexOf(i.prep), CUTS.indexOf(i.cut), i.group || 0], opt = v2 && i.kind !== 2 && i.opt || 0; if (i.note || opt) a.push(i.note || ''); if (opt) a.push(opt); return a; });
  const out = [v2 ? 2 : 1, dayNo(plan.date), dayNo(plan.until), plan.conds || '', plan.note || '', items, Math.max(0, LANGS.findIndex(l => l[0] === plan.lang))];
  // Version 2 adds options and guidelines. Older copies of this page refuse it, because they would show every option as one big meal.
  if (v2) out.push(opts, g ? [g.kcal || 0, g.plate || 0, Object.entries(g.times || {}).map(([n, t]) => [Number(n), mins(t[0]), mins(t[1])]), GUIDE_TEXTS.map(k => STANDARD[k].indexOf(g[k]) + 1 || g[k] || ''), (g.checks || []).reduce((n, i) => n | 1 << i, 0)] : 0);
  return JSON.stringify(out);
}
const int = (v, lo, hi) => { if (!Number.isInteger(v) || v < lo || v > hi) throw new Error('bad link'); return v; };
const str = (v, max) => { if (typeof v !== 'string' || v.length > max) throw new Error('bad link'); return v; };
const arr = (v, max) => { if (!Array.isArray(v) || v.length > max) throw new Error('bad link'); return v; };
function readGuide(a) {
  if (!a) return null;
  arr(a, 9); const g = { kcal: int(a[0], 0, 20000), plate: null, times: {}, checks: CONSIDER.map((_, i) => i).filter(i => int(a[4], 0, 2 ** CONSIDER.length - 1) >> i & 1) };
  if (a[1]) { arr(a[1], 4); if (a[1][0] !== 'n' && a[1][0] !== 'd') throw new Error('bad link'); g.plate = [a[1][0], ...[1, 2, 3].map(i => int(a[1][i], 0, 100))]; }
  arr(a[2], MEALS.length).forEach(t => { g.times[int(t[0], 0, MEALS.length - 1)] = [clock(int(t[1], 0, 1439)), clock(int(t[2], 0, 1439))]; });
  arr(a[3], 9); GUIDE_TEXTS.forEach((k, i) => { const v = a[3][i]; g[k] = typeof v === 'number' ? STANDARD[k][int(v, 1, STANDARD[k].length) - 1] : str(v, 1500); });
  return g;
}
export function unpack(text) {
  const a = JSON.parse(text), v2 = a[0] === 2;
  if (!Array.isArray(a) || (a[0] !== 1 && !v2)) throw new Error('bad link');
  arr(a[5], v2 ? MAX_ITEMS : 80);
  const conds = str(a[3], 4); if (!/^[kdbw]*$/.test(conds)) throw new Error('bad link');
  const opts = {};
  if (v2) arr(a[7], MEALS.length * MAX_OPTS).forEach(o => { const n = int(o[0], 0, MEALS.length - 1), picks = str(o[5], 8); if (!/^\d*$/.test(picks)) throw new Error('bad link'); arr(opts[n] ??= [], MAX_OPTS - 1).push({ title: str(o[1], OPT_TEXT.title), text: str(o[2], OPT_TEXT.text), prep: str(o[3], OPT_TEXT.prep), note: str(o[4], OPT_TEXT.note), picks }); });
  return { date: dayStr(int(a[1], 20000, 40000)), until: dayStr(int(a[2], 20000, 40000)), conds, note: str(a[4], 600), lang: LANGS[a[6] === undefined ? 0 : int(a[6], 0, LANGS.length - 1)][0], opts, guide: v2 ? readGuide(a[8]) : null,
    items: a[5].map(i => ({ code: int(i[0], 1, 99999), kind: int(i[1], 0, 2), meal: int(i[2], -1, MEALS.length - 1), qty: int(i[3], 1, 200000) / 100, unit: UNITS[int(i[4], 0, UNITS.length - 1)], freq: int(i[5], 0, FREQ.length - 1), prep: PREPS[int(i[6], -1, PREPS.length - 1)] || null, cut: CUTS[int(i[7], -1, CUTS.length - 1)] || null, group: int(i[8], 0, 8), note: i[9] === undefined ? '' : str(i[9], 200), opt: i[10] === undefined ? 0 : int(i[10], 0, opts[i[2]]?.length || 0) })) };
}
/** Splits the foods of one meal option into single foods and "choose N" groups, in their first order. */
export function grouped(list, picks = '') {
  const out = [], seen = new Set();
  for (const x of list) {
    const it = x.i || x, g = it.group ? list.filter(y => (y.i || y).group === it.group) : [x];
    if (g.length < 2) out.push({ pick: 0, list: [x] });
    else if (!seen.has(it.group)) { seen.add(it.group); out.push({ pick: Math.min(Math.max(1, Number(picks[it.group - 1]) || 1), g.length), list: g }); }
  }
  return out;
}
async function squeeze(bytes, Kind, max) {
  const reader = new Blob([bytes]).stream().pipeThrough(new Kind('gzip')).getReader(), parts = []; let n = 0;
  for (;;) { const { done, value } = await reader.read(); if (done) break; n += value.length; if (n > max) { reader.cancel(); throw new Error('bad link'); } parts.push(value); }
  const out = new Uint8Array(n); n = 0; for (const p of parts) { out.set(p, n); n += p.length; } return out;
}
/** Long plans are compressed so that they fit in a message and a QR code. */
async function toBytes(text) { const raw = enc.encode(text); return raw.length > 700 && globalThis.CompressionStream ? squeeze(raw, CompressionStream, 1e6) : raw; }
async function fromBytes(u8) { return dec.decode(u8[0] === 31 && u8[1] === 139 ? await squeeze(u8, DecompressionStream, 3e5) : u8); }
const enc = new TextEncoder(), dec = new TextDecoder();
async function key(pass, salt) {
  const k = await crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 600000 }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
export async function lock(text, pass) {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await key(pass, salt), enc.encode(text)));
  const out = new Uint8Array(28 + ct.length); out.set(salt); out.set(iv, 16); out.set(ct, 28); return b64(out);
}
export async function unlock(code, pass) {
  const u = unb64(code); return dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.slice(16, 28) }, await key(pass, u.slice(0, 16)), u.slice(28)));
}
/** #p= plain, #s= signed, #x= encrypted (the text inside may be signed). `sign` turns a payload into payload.signature. */
export async function toHash(plan, pass, sign) {
  const t = b64(await toBytes(pack(plan))), body = sign ? await sign(t) : t;
  if (pass) return '#x=' + await lock(body, pass);
  return (sign ? '#s=' : '#p=') + body;
}
/** Reads a link. Returns the plan and the text whose signature should be checked. */
export async function fromHash(hash, pass) {
  const kind = hash.slice(1, 2), rest = hash.slice(3), text = kind === 'x' ? await unlock(rest, pass) : rest;
  if (kind === 'x' && text.startsWith('[')) return { plan: unpack(text), signed: '' };
  return { plan: unpack(await fromBytes(unb64(text.split('.')[0]))), signed: kind === 'p' ? '' : text };
}

// ---------- patient view, also used for the builder preview ----------
const photoUrl = f => `${BASE}photos/${f.id}.webp`;
export const photo = (f, cls = '') => f.photo ? h('img', { class: cls, src: photoUrl(f), alt: '', loading: 'lazy', decoding: 'async', width: 160, height: 160, onerror: e => e.target.classList.add('gone') }) : null;
function foodRow(item, food, at, ctx) {
  const { L, condKeys, byId, done } = ctx;
  if (!food) return h('div', { class: 'row missing' }, h('p', {}, 'One food in this plan could not be shown. Refresh the page. If it is still missing, contact your dietitian.'));
  const steps = food.steps?.[item.prep], tips = condKeys.map(c => food.tips?.[c]).filter(Boolean), avoid = item.kind === 2, has = allergensIn(food, byId);
  const how = [item.prep && L.prep(item.prep), !L.si && item.cut && !['as_sold', 'liquid', 'whole_grain', 'flour'].includes(item.cut) && words(item.cut).toLowerCase()].filter(Boolean).join(', ');
  const body = h('div', { class: 'more' },
    food.photo && h('figure', {}, h('img', { src: photoUrl(food), alt: L.name(food), loading: 'lazy' }), food.credit && h('figcaption', {}, 'Photo: ', h('a', { href: food.credit.page, target: '_blank', rel: 'noopener noreferrer' }, food.credit.by), `, ${food.credit.lic}`)),
    food.about && h('p', {}, food.about),
    has.length > 0 && h('p', { class: 'contains' }, L.t('Contains: {x}', { x: has.map(L.allergen).join(', ') })),
    avoid && tips.map(x => h('p', { class: 'warnbox' }, x)),
    !avoid && food.choose && [h('h4', {}, L.t('How to choose it')), h('p', {}, food.choose)],
    !avoid && steps?.length > 0 && [h('h4', {}, `${L.t('How to prepare it')}: ${L.prep(item.prep).toLowerCase()}`), h('ol', {}, steps.map(x => h('li', {}, x)))],
    !avoid && !steps?.length && h('p', { class: 'quiet' }, L.t('Cooking steps are not written yet. Ask your dietitian how to prepare this.')),
    !avoid && tips.length > 0 && [h('h4', {}, L.t('Cooking tips for you')), tips.map(x => h('p', { class: 'tip' }, x))],
    !avoid && food.kind === 'food' && RAW_RULE[food.raw] && h('p', { class: food.raw === 'never' ? 'warn' : 'quiet' }, L.t(RAW_RULE[food.raw])));
  const portion = L.portion(item.qty, item.unit), pic = photo(food);
  const tick = done && !avoid && h('button', { type: 'button', class: 'tick', 'aria-pressed': String(done.has(at)), 'aria-label': `${L.t('Mark as eaten today')}: ${L.name(food)}`, onclick: e => e.currentTarget.setAttribute('aria-pressed', String(done.flip(at))) });
  return h('div', { class: 'row k' + item.kind }, h('details', {},
    h('summary', {}, h('span', { class: 'pic' + (avoid ? ' no' : '') }, pic || (avoid ? h('span', { class: 'cross' }) : portionPicture(item.qty, item.unit)), avoid && pic && h('span', { class: 'cross over', 'aria-hidden': 'true' })),
      h('span', { class: 'what' }, h('strong', {}, L.name(food)), L.alt(food) && h('span', { class: 'si' }, L.alt(food)),
        !avoid && h('span', { class: 'amt' }, pic && h('span', { class: 'mini', 'aria-hidden': 'true' }, portionPicture(item.qty, item.unit)), portion), !avoid && h('span', { class: 'how' }, [how, (item.freq > 0 || !item.opt) && L.freq(item.freq)].filter(Boolean).join('. ')),
        item.kind === 1 && h('span', { class: 'lim' }, L.t('Limit this food. Do not eat more than shown.')), item.note && h('span', { class: 'note' }, item.note)), h('span', { class: 'chev', 'aria-hidden': 'true' })), body), tick);
}
/** `trust` is 'ok', 'off' (no key published yet) or undefined for the builder preview. `done` tracks today's ticks. */
export function renderPlan(plan, data, { lang = plan.lang || 'en', trust, done } = {}) {
  const map = new Map(data.foods.foods.map(f => [f.code, f])), byId = new Map(data.foods.foods.map(f => [f.id, f])), cfg = data.config, L = speak(lang);
  const condKeys = CONDITIONS.filter(c => plan.conds.includes(c.code)).map(c => c.key), ctx = { L, condKeys, byId, done };
  const draft = isDraft(plan, data), ended = todayStr() > plan.until;
  const num = String(cfg.whatsapp_number || '').replace(/\D/g, '');
  const contact = num ? h('a', { class: 'btn', href: `https://wa.me/${num}`, rel: 'noopener noreferrer', target: '_blank' }, L.t('Message your dietitian')) : null;
  const all = plan.items.map((i, at) => ({ i, at })), eat = all.filter(x => x.i.kind !== 2), no = all.filter(x => x.i.kind === 2);
  const row = ({ i, at }) => foodRow(i, map.get(i.code), at, ctx);
  const meals = mealsUsed(plan), many = meals.some(n => optsOf(plan, n).length > 1);
  const foodsIn = (n, o) => eat.filter(x => x.i.meal === n && (x.i.opt || 0) === o);
  const rows = (list, picks) => grouped(list, picks).map(g => g.pick ? h('div', { class: 'swap' }, h('p', { class: 'swap-h' }, L.pick(g.pick)), g.list.map(row)) : row(g.list[0]));
  const option = (n, o, k) => [o.text && h('p', { class: 'lines' }, o.text), rows(foodsIn(n, k + 1), o.picks), o.prep && h('div', { class: 'recipe' }, h('h4', {}, L.t('How to prepare it')), h('p', { class: 'lines' }, o.prep)), o.note && h('div', { class: 'tip' }, h('strong', {}, L.t('Notes')), h('p', { class: 'lines' }, o.note))];
  const section = n => {
    const opts = optsOf(plan, n), time = plan.guide?.times?.[n], all = foodsIn(n, 0);
    return h('section', { id: 'meal' + n, class: 'meal' }, h('h2', {}, L.meal(n), time && h('span', { class: 'when' }, L.t('{a} to {b}', { a: L.time(time[0]), b: L.time(time[1]) }))), rows(all),
      opts.length === 1 ? h('div', { class: 'opt one' }, opts[0].title && h('h3', {}, opts[0].title), option(n, opts[0], 0)) : opts.length > 1 && [h('p', { class: 'pickone' }, L.t(all.length ? 'With the foods above, choose one option' : 'Choose one option')), opts.map((o, k) => h('details', { class: 'opt', open: k === 0 }, h('summary', {}, h('span', {}, h('small', {}, L.t('Option {n}', { n: k + 1 })), o.title && h('strong', {}, o.title)), h('span', { class: 'chev', 'aria-hidden': 'true' })), option(n, o, k)))]);
  };
  // With options, a day is counted in meals, because nobody eats every food in the plan.
  const units = many ? meals.map(n => eat.filter(x => x.i.meal === n).map(x => x.at)).filter(u => u.length) : eat.map(x => [x.at]);
  return h('div', { class: 'plan', lang },
    (draft || trust === 'off') && h('p', { class: 'test', role: 'note' }, h('strong', {}, L.t('Test version. Do not follow this plan.')), ' ', L.t(draft ? 'Some foods here are not approved by the dietitian yet.' : 'The sender of this plan could not be checked.')),
    ended && h('p', { class: 'test', role: 'note' }, h('strong', {}, L.t('This plan ended on {d}.', { d: L.date(plan.until) })), ' ', L.t('Contact your dietitian for a new one.')),
    h('header', { class: 'phead' }, h('p', { class: 'brand' }, h('span', { class: 'mark', 'aria-hidden': 'true' }, 'GT'), 'GT Nutri Life'), h('h1', {}, L.t('Your food plan')), h('p', {}, L.t('{a} to {b}', { a: L.date(plan.date), b: L.date(plan.until) })),
      h('p', { class: 'by' }, trust === 'ok' ? [h('span', { class: 'okmark', 'aria-hidden': 'true' }), L.t('Checked: this plan is from {n}.', { n: cfg.dietitian_name })] : L.t('From {n}', { n: cfg.dietitian_name }))),
    plan.note && h('p', { class: 'pnote' }, plan.note),
    L.si && h('p', { class: 'pnote quiet' }, L.t('Some details below are only in English.')),
    meals.length > 1 && h('nav', { class: 'chips', 'aria-label': L.t('Meals') }, meals.map(n => h('button', { type: 'button', onclick: e => e.target.closest('.plan').querySelector('#meal' + n).scrollIntoView({ block: 'start' }) }, L.meal(n)))),
    done && units.length > 0 && done.meter(units, L, many),
    meals.map(section),
    no.length > 0 && h('section', { class: 'meal no' }, h('h2', {}, L.t('Do not eat these')), no.map(row)),
    guideView(plan.guide, L),
    h('section', { class: 'measure' }, h('h2', {}, L.t('How to measure')), h('div', { class: 'mgrid' }, [['cup', '1 cup is a 200 ml tea cup'], ['tbsp', '1 tablespoon is 15 ml'], ['matchbox', 'A matchbox-sized piece is 4 × 3 × 1 cm']].map(([u, t]) => h('div', {}, portionPicture(1, u), h('p', {}, L.t(t)))))),
    h('footer', { class: 'pfoot' }, h('p', {}, h('strong', {}, cfg.dietitian_name)), h('p', {}, cfg.dietitian_title), cfg.registration && h('p', {}, cfg.registration), contact,
      h('p', { class: 'quiet' }, L.t('This plan was made for one person. Do not share it. It does not replace medical care. If you feel unwell, contact your doctor.')), h('p', { class: 'quiet' }, cfg.developer && `App by ${cfg.developer}. `, h('a', { href: BASE + 'credits.html' }, 'Photo credits'))));
}
/** A round chart of the meal plate. Percentages are written beside it, so the colours are never the only cue. */
export function plateChart(plate, L) {
  const [type, ...v] = plate, names = PLATE[type]; let at = 0;
  const svg = s('svg', { viewBox: '0 0 100 100', 'aria-hidden': 'true', class: 'pie' });
  v.forEach((p, i) => { if (!p) return; const a = at / 50 * Math.PI, b = (at += p) / 50 * Math.PI; svg.append(p >= 100 ? s('circle', { cx: 50, cy: 50, r: 47, class: 'pie' + i }) : s('path', { d: `M50 50L${50 + 47 * Math.sin(a)} ${50 - 47 * Math.cos(a)}A47 47 0 ${p > 50 ? 1 : 0} 1 ${50 + 47 * Math.sin(b)} ${50 - 47 * Math.cos(b)}Z`, class: 'pie' + i })); });
  return h('div', { class: 'platebox' }, svg, h('ul', {}, v.map((p, i) => h('li', {}, h('span', { class: 'key pie' + i, 'aria-hidden': 'true' }), `${L.t(names[i])}: ${p}%`))));
}
export function guideView(g, L) {
  if (!g) return null;
  const block = (title, body) => body && h('div', { class: 'gblock' }, h('h3', {}, L.t(title)), body), text = k => g[k] && h('p', { class: 'lines' }, L.own(g[k]).split('\n').map((x, i) => [i > 0 && '\n', /^\s*\d+\s*\./.test(x) ? h('strong', {}, x) : x]));
  const daily = [g.kcal > 0 && [L.t('Energy'), `${g.kcal} kcal`], g.water && [L.t('Water'), L.own(g.water)], g.oil && [L.t('Coconut oil'), L.own(g.oil)]].filter(Boolean);
  const parts = [block('Daily targets', daily.length > 0 && h('dl', {}, daily.map(([a, b]) => h('div', {}, h('dt', {}, a), h('dd', {}, b))))), block('Your plate', g.plate && plateChart(g.plate, L)), block('Things to remember', g.checks?.length > 0 && h('ul', { class: 'dots' }, g.checks.map(i => h('li', {}, L.t(CONSIDER[i]))))), block('Foods to limit or avoid', text('avoid')), block('Exercise', text('exercise')), block('Special instructions', text('special'))].filter(Boolean);
  return parts.length ? h('section', { class: 'guide' }, h('h2', {}, L.t('Guidelines')), parts) : null;
}
/** A plan is a test while any food in it is missing or not approved. */
export function isDraft(plan, data) { return plan.items.some(i => !data.foods.foods.find(f => f.code === i.code)?.approved_on); }
