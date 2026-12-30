// Words on the patient page. Sinhala is a draft: it is offered on real plans only after a native reader
// has checked it and "sinhala_checked" is set to true in data/config.json.
import { MEALS, FREQ, portionText, qtyText, prepLabel, niceDate } from './core.js';
const SI = {
  'Your food plan': 'ඔබේ ආහාර සැලැස්ම', '{a} to {b}': '{a} සිට {b} දක්වා', 'From {n}': '{n} වෙතින්',
  'Test version. Do not follow this plan.': 'මෙය පරීක්ෂණ පිටපතකි. මෙම සැලැස්ම අනුගමනය නොකරන්න.',
  'Some foods here are not approved by the dietitian yet.': 'මෙහි ඇතැම් ආහාර තවම පෝෂණවේදියා විසින් අනුමත කර නැත.',
  'The sender of this plan could not be checked.': 'මෙම සැලැස්ම එවූ පුද්ගලයා තහවුරු කළ නොහැක.',
  'This plan ended on {d}.': 'මෙම සැලැස්ම {d} දින අවසන් විය.', 'Contact your dietitian for a new one.': 'අලුත් සැලැස්මක් සඳහා ඔබේ පෝෂණවේදියා අමතන්න.',
  'Checked: this plan is from {n}.': 'තහවුරු කළා: මෙම සැලැස්ම {n} වෙතිනි.',
  'Choose only one of these': 'මේවායින් එකක් පමණක් තෝරන්න', 'Do not eat these': 'මේවා අනුභව නොකරන්න',
  'Limit this food. Do not eat more than shown.': 'මෙම ආහාරය සීමා කරන්න. පෙන්වා ඇති ප්‍රමාණයට වඩා අනුභව නොකරන්න.',
  'How to choose it': 'තෝරා ගන්නා ආකාරය', 'How to prepare it': 'පිළියෙළ කරන ආකාරය', 'Cooking tips for you': 'ඔබට පිසීමේ උපදෙස්',
  'Cooking steps are not written yet. Ask your dietitian how to prepare this.': 'පිසීමේ පියවර තවම ලියා නැත. පිළියෙළ කරන ආකාරය ඔබේ පෝෂණවේදියාගෙන් අසන්න.',
  'Contains: {x}': 'අඩංගු වේ: {x}', 'How to measure': 'මනින ආකාරය',
  '1 cup is a 200 ml tea cup': 'කෝප්ප 1ක් යනු මිලිලීටර් 200 තේ කෝප්පයකි', '1 tablespoon is 15 ml': 'මේස හැඳි 1ක් මිලිලීටර් 15කි', 'A matchbox-sized piece is 4 × 3 × 1 cm': 'ගිනි පෙට්ටියක ප්‍රමාණයේ කැබැල්ලක් සෙ.මී. 4 × 3 × 1 කි',
  'Message your dietitian': 'ඔබේ පෝෂණවේදියාට පණිවිඩයක් යවන්න',
  'This plan was made for one person. Do not share it. It does not replace medical care. If you feel unwell, contact your doctor.': 'මෙම සැලැස්ම එක් පුද්ගලයෙකු සඳහා පමණි. එය බෙදා නොගන්න. මෙය වෛද්‍ය ප්‍රතිකාර වෙනුවට භාවිත කළ නොහැක. ඔබට අසනීපයක් දැනේ නම් වෛද්‍යවරයා අමතන්න.',
  'Larger text': 'විශාල අකුරු', 'Normal text': 'සාමාන්‍ය අකුරු', 'Print or save as PDF': 'මුද්‍රණය හෝ PDF ලෙස සුරකින්න', 'Shopping list': 'මිලදී ගැනීමේ ලැයිස්තුව', 'Meal reminders': 'ආහාර වේල් මතක් කිරීම්',
  'Mark as eaten today': 'අද අනුභව කළ බව සලකුණු කරන්න', '{a} of {b} done today': 'අද {b} න් {a} ක් අවසන්', 'Meals': 'ආහාර වේල්', 'Close': 'වසන්න', 'Copy list': 'ලැයිස්තුව පිටපත් කරන්න', 'Copied': 'පිටපත් කළා',
  'Can be eaten raw. Wash well first.': 'අමුවෙන් අනුභව කළ හැක. පළමුව හොඳින් සෝදන්න.', 'Cook before eating.': 'අනුභව කිරීමට පෙර පිසන්න.', 'Ready to eat as sold.': 'මිලදී ගත් ආකාරයෙන්ම අනුභව කළ හැක.', 'Use in cooked dishes.': 'පිසූ ආහාරවල භාවිත කරන්න.',
  'Never eat this raw. Raw cassava can release cyanide. Peel it and boil it fully with the lid off.': 'මෙය කිසිවිටෙක අමුවෙන් අනුභව නොකරන්න. අමු මඤ්ඤොක්කා වලින් සයනයිඩ් නිකුත් විය හැක. පොත්ත ඉවත් කර පියන විවෘතව හොඳින් තම්බන්න.',
  'Some details below are only in English.': 'පහත ඇතැම් විස්තර ඉංග්‍රීසියෙන් පමණි.'
};
const SI_MEALS = ['උදේ ආහාරය', 'පෙරවරු කෙටි ආහාරය', 'දිවා ආහාරය', 'සවස කෙටි ආහාරය', 'රාත්‍රී ආහාරය', 'නින්දට පෙර'];
const SI_FREQ = ['සෑම දිනකම', 'සතියකට දින 5ක්', 'සතියකට දින 4ක්', 'සතියකට දින 3ක්', 'සතියකට දින 2ක්', 'සතියකට වරක්', 'සති දෙකකට වරක්'];
const SI_UNITS = { cup: 'කෝප්ප', glass: 'වීදුරු', tbsp: 'මේස හැඳි', tsp: 'තේ හැඳි', g: 'ග්‍රෑම්', ml: 'මිලිලීටර්', piece: 'කැබලි', whole: 'සම්පූර්ණ', slice: 'පෙති', matchbox: 'ගිනි පෙට්ටියක ප්‍රමාණයේ කැබලි', handful: 'අහුරු' };
const SI_PREPS = { as_is: 'එලෙසම අනුභව කරන්න', baked: 'බේක් කළ', boiled: 'තැම්බූ', curry: 'හොදි', deep_fried: 'ගැඹුරු තෙලේ බැදි', fried: 'බැදි', grilled: 'ග්‍රිල් කළ', juice: 'යුෂ', mallung: 'මැල්ලුම්', mashed: 'පොඩි කළ', milk_rice: 'කිරිබත්', omelette: 'ඔම්ලට්', pittu: 'පිට්ටු', porridge: 'කැඳ', raw_fruit: 'නැවුම් පලතුරු', raw_salad: 'අමු සලාද', roasted: 'බැදපු (තෙල් නැතිව)', roti: 'රොටි', sambol: 'සම්බෝල', sour_curry: 'ඇඹුල් තියල්', steamed: 'හුමාලයෙන් තැම්බූ', stir_fried: 'ඉක්මනින් බැදි', tempered: 'තෙල් දාලා', toasted: 'ටෝස්ට් කළ' };
const SI_ALLERGENS = { peanut: 'රටකජු', 'tree nuts': 'කජු වැනි ඇට වර්ග', sesame: 'තල', milk: 'කිරි', egg: 'බිත්තර', fish: 'මාළු', wheat: 'තිරිඟු', coconut: 'පොල්' };
const SI_MONTHS = ['ජනවාරි', 'පෙබරවාරි', 'මාර්තු', 'අප්‍රේල්', 'මැයි', 'ජූනි', 'ජූලි', 'අගෝස්තු', 'සැප්තැම්බර්', 'ඔක්තෝබර්', 'නොවැම්බර්', 'දෙසැම්බර්'];
export const LANGS = [['en', 'English'], ['si', 'සිංහල']];
export function speak(lang) {
  const si = lang === 'si', fill = (t, v) => t.replace(/\{(\w)\}/g, (_, k) => v[k]);
  return {
    lang, si,
    t: (key, v = {}) => fill(si ? SI[key] || key : key, v),
    meal: n => si ? SI_MEALS[n] : MEALS[n],
    freq: n => si ? SI_FREQ[n] : FREQ[n],
    portion: (q, u) => si ? `${SI_UNITS[u]} ${qtyText(q)}` : portionText(q, u),
    prep: p => si && SI_PREPS[p] || prepLabel(p),
    allergen: a => si ? SI_ALLERGENS[a] || a : a,
    name: f => si && f.si_script || f.name,
    alt: f => { const o = si ? f.name : f.si_script || f.si; return o && o.toLowerCase() !== f.name.toLowerCase() || si ? o : ''; },
    date: d => { if (!si) return niceDate(d); const [y, m, n] = d.split('-').map(Number); return `${y} ${SI_MONTHS[m - 1]} ${n}`; }
  };
}
