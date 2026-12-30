// Ready-made meals, taken from the practice's own meal plan template. The dietitian can change everything after adding them.
import { STANDARD, CONSIDER, MEALS, MAX_ITEMS, MAX_OPTS, OPT_TEXT, ORDER } from './core.js';
const [BREAKFAST, MID, LUNCH, EVENING, DINNER, , EARLY, BEFORE] = MEALS.map((_, n) => n);
// A food is [id, amount, measure, choose-one group, cooking type]. The last two can be left out.
const g = (group, ids, qty, unit, prep) => ids.map(id => [id, qty, unit, group, prep]);
const fruit = n => [['apple', 1, 'whole', n], ['orange', 1, 'whole', n], ['grapes', 10, 'whole', n], ['pear', 1, 'whole', n], ['guava', 1, 'whole', n], ['papaya', 100, 'g', n], ['pineapple', 2, 'slice', n]];

/** What the rice and curry builder offers. `on` is ticked when it opens. */
export const RICE = {
  rice: { label: 'Rice', all: ['rice_red', 'rice_parboiled', 'rice_white'], on: ['rice_red', 'rice_parboiled'], unit: 'cup' },
  pulse: { label: 'Dhal or other pulse curry', group: 'pulse_curry', on: ['dhal_curry', 'chickpea_curry', 'green_gram_curry'], unit: 'tbsp' },
  protein: { label: 'Fish, meat or egg', group: 'protein_curry', on: ['fish_white_curry', 'fish_red_curry', 'fish_grilled', 'chicken_curry', 'chicken_grilled'], unit: 'g' },
  veg: { label: 'Vegetable curries', group: 'veg_curry', on: ['beans_curry', 'carrot_curry', 'cabbage_curry', 'brinjal_curry', 'bitter_gourd_curry', 'snake_gourd_curry', 'ridge_gourd_curry', 'okra_curry', 'pumpkin_curry', 'beetroot_curry'], unit: 'tbsp' },
  green: { label: 'Mallung, sambol or salad', group: 'sambol', on: ['vegetable_salad', 'gotukola_sambol', 'mukunuwenna_mallung'], unit: 'tbsp' },
  fruit: { label: 'Fruit', all: fruit(0).map(x => x[0]), on: [], unit: '' }
};
export const RICE_AMOUNTS = { rice: 1, pulse: 2, protein: 30, veg: 3, green: 3 };
/** Builds one rice and curry option. `picked` holds the ticked food ids for each part, `amounts` the amounts, `pick` how many vegetable curries to eat. */
export function riceAndCurry(picked, amounts = RICE_AMOUNTS, pick = 2) {
  const items = [];
  Object.keys(RICE).forEach((k, n) => { for (const id of picked[k] || []) items.push(k === 'fruit' ? fruit(n + 1).find(x => x[0] === id) : id === 'egg_curry' ? [id, 1, 'whole', n + 1] : [id, amounts[k], RICE[k].unit, n + 1]); });
  return { title: 'Rice and curry', items, picks: `111${pick}11`, prep: 'Measure the rice after it is cooked. Fill the rest of the plate with vegetables.\nCook with little oil and thin coconut milk.', note: '' };
}
const RC = (cups, pulse, withFruit) => riceAndCurry({ ...Object.fromEntries(Object.entries(RICE).map(([k, r]) => [k, r.on])), fruit: withFruit ? RICE.fruit.all : [] }, { ...RICE_AMOUNTS, rice: cups, pulse });

export const PRESETS = [
  { meal: EARLY, title: 'Water', items: [['water', 1, 'glass']] },
  { meal: BREAKFAST, title: 'Oats porridge with nuts and a boiled egg', items: [['oats', .75, 'cup'], ...g(1, ['almond', 'walnut', 'peanut'], 1, 'tbsp'), ['egg', 1, 'whole', 0, 'boiled']], prep: 'Cook the oats in 1½ cups of water until soft. Add ½ teaspoon of cinnamon powder and the chopped nuts. Serve with the boiled egg.', note: '¾ cup of rolled oats is about 60 g. It makes about 1½ cups of porridge.' },
  { meal: BREAKFAST, title: 'Bread with egg and vegetables', items: [['bread_brown', 3, 'slice', 0, 'as_is'], ['egg', 1, 'whole', 1, 'omelette'], ['egg_white', 2, 'whole', 1, 'omelette'], ['boiled_vegetables', .75, 'cup']], prep: 'Scramble the egg with 1 teaspoon of olive oil. Boil the vegetables, or cook them in a pan with very little oil.', note: 'Choose whole wheat bread. Use vegetables such as cabbage, beans, carrot, broccoli and capsicum.' },
  { meal: BREAKFAST, ...RC(1.5, 3) },
  { meal: MID, title: 'Fresh fruit', items: fruit(1) },
  { meal: MID, title: 'Nuts and seeds', items: g(1, ['almond', 'walnut', 'cashew', 'peanut', 'pumpkin_seed', 'sunflower_seed'], 28, 'g'), note: '28 g is about 1 small handful. Choose unsalted.' },
  { meal: MID, title: 'Carrot and cabbage slaw with lime', items: [['cabbage_carrot_slaw', .5, 'cup']], prep: 'Mix shredded cabbage and grated carrot. Add fresh lime juice, black pepper and a very small amount of salt. Mix well.' },
  { meal: LUNCH, ...RC(1, 2, true) },
  { meal: LUNCH, title: 'Pasta or noodles with vegetables', items: [['noodles', 1, 'cup', 0, 'boiled'], ['egg_white', 2, 'whole', 1, 'boiled'], ['fish_grilled', 30, 'g', 1], ['chicken_grilled', 30, 'g', 1], ['boiled_vegetables', 1, 'cup'], ...fruit(2)], prep: 'Boil the pasta or noodles, then drain. Boil the vegetables or cook them with very little oil, then mix.', note: 'Choose whole wheat pasta or whole grain noodles.' },
  { meal: LUNCH, title: 'Whole grain toast with egg and avocado', items: [['bread_brown', 2, 'slice', 0, 'toasted'], ['egg', 1, 'whole', 0, 'boiled'], ['avocado', 1, 'tbsp'], ['boiled_vegetables', 1, 'cup', 1], ['vegetable_salad', 1, 'cup', 1]] },
  { meal: EVENING, title: 'Tea or milk coffee with nuts', items: [['milk_tea', 1, 'cup'], ['almond', 4, 'piece', 1], ['peanut', 5, 'piece', 1, 'roasted']], note: 'Do not drink milk coffee on an empty stomach. Best without sugar. Use low-fat milk or a moderate amount of milk. Do not have it with cakes, biscuits or sweets.' },
  { meal: EVENING, title: 'Fresh fruit', items: fruit(1) },
  { meal: EVENING, title: 'Boiled or roasted chickpeas', items: [['chickpea', .25, 'cup', 0, 'boiled']] },
  { meal: EVENING, title: 'Green tea', items: [['green_tea', 1, 'cup']], note: 'Without sugar.' },
  { meal: BEFORE, title: 'Vegetables or vegetable soup', items: g(1, ['boiled_vegetables', 'vegetable_soup'], 1, 'cup'), note: '1 bowl. Keep the vegetable pieces in the soup.' },
  { meal: DINNER, title: 'Mixed soup', items: [['mixed_soup', 1.5, 'cup']], prep: 'Use mixed vegetables, 30 g of skinless chicken, lentils if you like, 1 to 2 tablespoons of vermicelli, low-GI rice or oats, and 1 teaspoon of coconut oil.', note: '1 bowl.' },
  { meal: DINNER, ...RC(1, 2) },
  { meal: DINNER, title: 'Roti, dosai, string hoppers, pittu or idli', items: [['atta_roti', 2, 'piece', 1], ['dosai', 2, 'piece', 1], ['string_hoppers', 6, 'piece', 1], ['pittu', 1, 'cup', 1], ['idli', 2, 'piece', 1], ...g(2, ['dhal_curry', 'chickpea_curry', 'green_gram_curry'], 2, 'tbsp'), ...g(3, ['fish_white_curry', 'fish_grilled', 'chicken_curry', 'chicken_grilled'], 30, 'g'), ...g(4, ['mixed_vegetable_curry', 'beans_curry', 'carrot_curry', 'pumpkin_curry'], 3, 'tbsp'), ['boiled_vegetables', 3, 'tbsp', 4], ['pol_sambol', 1, 'tbsp'], ['lunu_miris', 1, 'tsp']], note: 'Make each roti the size of your palm. You can have up to 8 small string hoppers. Coconut sambol and lunu miris are optional.' },
  { meal: DINNER, title: 'Quinoa or bread with soup or vegetables', items: [['quinoa', 1, 'cup', 1], ['bread_brown', 2, 'slice', 1, 'as_is'], ['vegetable_soup', 1, 'cup', 2], ['boiled_vegetables', 1, 'cup', 2], ['chicken_grilled', 30, 'g', 3], ['fish_grilled', 30, 'g', 3], ['chickpea', .5, 'cup', 3, 'boiled'], ['dhal', .5, 'cup', 3, 'boiled']], prep: 'Shred the chicken into the soup, or serve the vegetables with 1 teaspoon of olive oil.' },
  { meal: DINNER, title: 'Pasta or noodles with egg, fish or chicken', items: [['noodles', 1, 'cup', 0, 'boiled'], ['egg', 1, 'whole', 1, 'omelette'], ['egg_white', 2, 'whole', 1, 'omelette'], ['fish_grilled', 30, 'g', 1], ['chicken_grilled', 30, 'g', 1], ['boiled_vegetables', 1, 'cup']], note: 'Add more vegetables than noodles.' }
];
export const TIMES = { [EARLY]: ['04:00', '05:00'], [BREAKFAST]: ['07:00', '08:00'], [MID]: ['10:30', '11:30'], [LUNCH]: ['13:00', '14:00'], [EVENING]: ['16:30', '17:00'], [BEFORE]: ['19:00', '19:30'], [DINNER]: ['19:30', '20:30'] };
export const newGuide = () => ({ kcal: 0, plate: null, times: {}, ...Object.fromEntries(Object.keys(STANDARD).map(k => [k, ''])), checks: [] });
export const standardGuide = () => ({ ...newGuide(), times: structuredClone(TIMES), plate: ['n', 50, 20, 30], ...Object.fromEntries(Object.entries(STANDARD).map(([k, v]) => [k, v.at(-1)])), checks: CONSIDER.map((_, i) => i) });

// ---------- files from the Meal Plan Generator ----------
const SLOTS = { earlyMorning: EARLY, breakfast: BREAKFAST, midMorning: MID, lunch: LUNCH, eveningSnack: EVENING, beforeDinner: BEFORE, dinner: DINNER };
const clean = (v, max) => typeof v === 'string' || typeof v === 'number' ? String(v).replace(/\r/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, max) : '';
/** Reads one option written as free text: the first line is its title, and "(Preparation: …)" becomes the cooking text. */
export function readOption(raw) {
  let t = clean(raw, 4000), prep = '', cut = false;
  const m = /[([]\s*preparation\s*:\s*/i.exec(t);
  if (m) { let depth = 1, i = m.index + m[0].length; const from = i; for (; i < t.length && depth; i++) depth += '(['.includes(t[i]) ? 1 : ')]'.includes(t[i]) ? -1 : 0; prep = t.slice(from, depth ? i : i - 1).trim(); t = (t.slice(0, m.index) + t.slice(i)).trim(); }
  let [title, ...rest] = t.split('\n'); title = title.trim(); let text = rest.join('\n').trim();
  if (title.length > OPT_TEXT.title) { text = t; title = ''; }
  if (text.length > OPT_TEXT.text || prep.length > OPT_TEXT.prep) cut = true;
  return { title, text: text.slice(0, OPT_TEXT.text), prep: prep.slice(0, OPT_TEXT.prep), note: '', picks: '', cut };
}
/** Turns a saved Meal Plan Generator file into plan parts. Nothing leaves the browser. */
export function fromGenerator(d) {
  if (!d?.mealPlan?.meals || typeof d.mealPlan.meals !== 'object') throw new Error('not a meal plan');
  const mp = d.mealPlan, p = d.patient || {}, m = d.measurements || {}, gl = d.guidelines || {}, opts = {}, guide = newGuide(); let cut = 0;
  for (const [k, n] of Object.entries(SLOTS)) {
    const old = mp.meals[k], list = (Array.isArray(mp.meals[k + 'Options']) ? mp.meals[k + 'Options'] : old ? [old] : []).filter(x => clean(x, 10));
    if (list.length) opts[n] = list.slice(0, MAX_OPTS).map(x => { const { cut: c, ...o } = readOption(x); if (c) cut++; return o; });
    cut += Math.max(0, list.length - MAX_OPTS);
    const t = mp.mealTimes?.[k], ok = v => /^([01]\d|2[0-3]):[0-5]\d$/.test(v); if (ok(t?.start) && ok(t?.end)) guide.times[n] = [t.start, t.end];
  }
  guide.kcal = Math.min(20000, Math.max(0, Math.round(Number(mp.calorieTarget)) || 0));
  const pl = mp.mealPlate, v = pl && [pl.vegetables, pl.protein, pl.grains].map(x => Math.round(Number(x))); if (v?.every(x => x >= 0 && x <= 100) && v[0] + v[1] + v[2] === 100) guide.plate = [pl.patientType === 'diabetic' ? 'd' : 'n', ...v];
  for (const [k, from] of [['water', 'waterIntake'], ['oil', 'coconutOil'], ['exercise', 'exercise'], ['avoid', 'foodsToAvoid'], ['special', 'specialInstructions']]) { const t = clean(gl[from], 5000); if (t.length > 1500) cut++; guide[k] = t.slice(0, 1500); }
  if (Array.isArray(gl.checkboxes)) guide.checks = CONSIDER.map((_, i) => i).filter(i => gl.checkboxes[i] === true);
  const day = v => /^\d{4}-\d\d-\d\d$/.test(v) ? v : '';
  return { opts, guide, cut, patient: { name: clean(p.name, 80), regNo: clean(p.regNo, 40), age: clean(p.age, 10), gender: clean(p.gender, 20), height: clean(m.height, 6), weight: clean(m.weight, 6), target: clean(m.targetWeight, 6), next: day(p.nextFollowupDate) } };
}
export { MAX_ITEMS, MAX_OPTS, ORDER };
