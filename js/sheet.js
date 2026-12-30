// The A4 meal plan that is printed or saved as a PDF. The builder and the patient page both use it.
import { h, CONDITIONS, optsOf, mealsUsed, grouped, guideView, isDraft } from './core.js';
import { speak } from './i18n.js';

/** `patient` is only given by the builder. Those details are never in a link. */
export function renderSheet({ plan, data, lang = plan.lang || 'en', trust, patient }) {
  const L = speak(lang), cfg = data.config, map = new Map(data.foods.foods.map(f => [f.code, f])), p = patient || {};
  const eat = plan.items.filter(i => i.kind !== 2), no = plan.items.filter(i => i.kind === 2), keys = CONDITIONS.filter(c => plan.conds.includes(c.code)).map(c => c.key);
  const name = i => map.has(i.code) ? L.name(map.get(i.code)) : '?', extra = i => [i.freq > 0 && L.freq(i.freq), i.kind === 1 && L.t('Limit'), i.note].filter(Boolean).join('. ');
  const one = i => [h('strong', {}, name(i)), `, ${L.portion(i.qty, i.unit)}`, extra(i) && ` (${extra(i)})`];
  // Foods that swap for each other share one line. The amount is written once when it is the same for all of them.
  const line = g => {
    if (!g.pick) return h('li', {}, one(g.list[0]));
    const same = g.list.every(i => i.qty === g.list[0].qty && i.unit === g.list[0].unit), label = g.pick > 1 ? L.t('Any {n} of', { n: g.pick }) : L.t('Any one of');
    return h('li', {}, h('strong', {}, same ? `${label} (${L.portion(g.list[0].qty, g.list[0].unit)}${g.pick > 1 ? ' × ' + g.pick : ''}): ` : `${label}: `), g.list.map((i, n) => [n > 0 && ', ', name(i), !same && ` (${L.portion(i.qty, i.unit)})`, extra(i) && ` [${extra(i)}]`]));
  };
  const foods = (n, o, picks) => { const l = eat.filter(i => i.meal === n && (i.opt || 0) === o); return l.length > 0 && h('ul', { class: 'dots' }, grouped(l, picks).map(line)); };
  const meal = n => {
    const opts = optsOf(plan, n), t = plan.guide?.times?.[n];
    return h('section', { class: 'd-meal' }, h('h3', {}, L.meal(n), t && h('span', {}, `${L.time(t[0])} – ${L.time(t[1])}`)), foods(n, 0),
      opts.map((o, k) => h('div', { class: 'd-opt' }, (opts.length > 1 || o.title) && h('h4', {}, [opts.length > 1 && L.t('Option {n}', { n: k + 1 }), o.title].filter(Boolean).join(': ')), o.text && h('p', { class: 'lines' }, o.text), foods(n, k + 1, o.picks), o.prep && h('p', { class: 'lines' }, h('strong', {}, `${L.t('How to prepare it')}: `), o.prep), o.note && h('p', { class: 'lines' }, h('strong', {}, `${L.t('Notes')}: `), o.note))));
  };
  const recipes = new Map();
  for (const i of eat) { const f = map.get(i.code), steps = f?.steps?.[i.prep]; if (steps?.length && !['as_is', 'raw_fruit', 'drink'].includes(i.prep) && !recipes.has(f.code + i.prep)) recipes.set(f.code + i.prep, h('div', { class: 'd-rec' }, h('h4', {}, f.kind === 'dish' ? L.name(f) : `${L.name(f)} (${L.prep(i.prep).toLowerCase()})`), h('ol', {}, steps.map(x => h('li', {}, x))), keys.map(k => f.tips?.[k]).filter(Boolean).map(x => h('p', {}, x)))); }
  const cm = Number(p.height), kg = Number(p.weight), bmi = cm > 0 && kg > 0 ? (kg / (cm / 100) ** 2).toFixed(1) : '';
  const info = [['Name', p.name], ['Reg no.', p.regNo], ['Age', p.age], ['Gender', p.gender], ['Height', p.height && `${p.height} cm`], ['Weight', p.weight && `${p.weight} kg`], ['BMI', bmi], ['Target weight', p.target && `${p.target} kg`], ['Next visit', p.next && L.date(p.next)], ['Plan dates', L.t('{a} to {b}', { a: L.date(plan.date), b: L.date(plan.until) })]].filter(x => x[1]);
  return h('article', { class: 'doc', lang },
    (isDraft(plan, data) || trust === 'off') && h('p', { class: 'd-test' }, L.t('Test version. Do not follow this plan.')),
    h('header', {}, h('p', { class: 'd-brand' }, h('span', { class: 'mark', 'aria-hidden': 'true' }, 'GT'), 'GT Nutri Life'), h('p', { class: 'd-by' }, h('strong', {}, cfg.dietitian_name), h('br'), cfg.dietitian_title, h('br'), cfg.registration)),
    h('h1', {}, L.t('Personalized meal plan')), h('dl', { class: 'd-info' }, info.map(([a, b]) => h('div', {}, h('dt', {}, L.t(a)), h('dd', {}, b)))),
    plan.note && h('p', { class: 'd-note lines' }, plan.note),
    h('h2', {}, L.t('Daily meal schedule')), mealsUsed(plan).map(meal),
    no.length > 0 && h('section', { class: 'd-meal' }, h('h3', {}, L.t('Do not eat these')), h('p', {}, no.map(i => name(i) + (i.note ? ` (${i.note})` : '')).join(', '))),
    guideView(plan.guide, L),
    recipes.size > 0 && [h('h2', {}, L.t('How to prepare the dishes')), h('div', { class: 'd-recs' }, [...recipes.values()])],
    h('footer', {}, L.t('This plan was made for one person. Do not share it. It does not replace medical care. If you feel unwell, contact your doctor.')));
}
/** Puts the sheet on the page while the browser prints, so Ctrl+P gives the same result as the button. `get` returns null when there is no plan to print. */
export function printSheet(get) {
  let doc = null; const off = () => { doc?.remove(); doc = null; document.documentElement.classList.remove('printing'); };
  addEventListener('beforeprint', () => { off(); const o = get(); if (!o) return; doc = renderSheet(o); document.body.append(doc); document.documentElement.classList.add('printing'); });
  addEventListener('afterprint', off);
}
