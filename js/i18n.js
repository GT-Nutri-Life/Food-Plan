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
  'Option {n}': 'විකල්පය {n}',
  'Choose one option': 'එක් විකල්පයක් තෝරන්න',
  'With the foods above, choose one option': 'ඉහත ආහාර සමඟ එක් විකල්පයක් තෝරන්න',
  'Choose any {n} of these': 'මේවායින් {n}ක් තෝරන්න',
  'Notes': 'සටහන්',
  '{a} of {b} meals done today': 'අද ආහාර වේල් {b}න් {a}ක් අවසන්',
  'Guidelines': 'මාර්ගෝපදේශ',
  'Daily targets': 'දෛනික ඉලක්ක',
  'Energy': 'ශක්තිය',
  'Water': 'ජලය',
  'Coconut oil': 'පොල් තෙල්',
  'Your plate': 'ඔබේ ආහාර පිඟාන',
  'Things to remember': 'සලකා බැලිය යුතු කරුණු',
  'Foods to limit or avoid': 'සීමා කළ යුතු හෝ වැළකිය යුතු ආහාර',
  'Exercise': 'ව්‍යායාම',
  'Special instructions': 'විශේෂ උපදෙස්',
  'Carbohydrate': 'කාබෝහයිඩ්‍රේට්',
  'Protein': 'ප්‍රෝටීන්',
  'Fat': 'මේදය',
  'Non-starchy vegetables': 'පිෂ්ටය අඩු එළවළු',
  '2 to 3 litres a day': 'දිනකට ලීටර් 2 සිට 3 දක්වා',
  '2 to 3 teaspoons a day': 'දිනකට තේ හැඳි 2 සිට 3 දක්වා',
  'Personalized meal plan': 'පෞද්ගලික ආහාර සැලැස්ම',
  'Daily meal schedule': 'දෛනික ආහාර කාලසටහන',
  'How to prepare the dishes': 'ආහාර පිළියෙළ කරන ආකාරය',
  'Any one of': 'මේවායින් එකක්',
  'Any {n} of': 'මේවායින් {n}ක්',
  'Name': 'නම',
  'Reg no.': 'ලියාපදිංචි අංකය',
  'Age': 'වයස',
  'Gender': 'ස්ත්‍රී/පුරුෂ',
  'Height': 'උස',
  'Weight': 'බර',
  'Target weight': 'ඉලක්ක බර',
  'BMI': 'BMI',
  'Next visit': 'ඊළඟ පරීක්ෂාව',
  'Plan dates': 'සැලැස්මේ දින',
  'Limit': 'සීමා කරන්න',
  'Have your three main meals on time in small portions. Do not skip any meal.': 'ඔබේ ප්‍රධාන ආහාර 3 කාලසිරිතට කුඩා ප්‍රමාණවලින් ගන්න, ආහාර මඟ හැරීමෙන් වළකින්න',
  'Eat less salt.': 'අඩු ලුණු ආහාර වේලක් ගන්න',
  'Eat fruit rather than drinking fruit juice.': 'පලතුරු යුෂ ගනු වෙනුවට පලතුරු ආහාරයට ගැනීම වඩා යෝග්‍ය',
  'Choose small fish such as herrings (salaya), hurulla, salmon, handella and sprats.': 'කුඩා මාළු (සාලයා, හරුල්ලා, සල්මන්, හඳල්ල, ස්ප්‍රැට්ස්) ආහාරයට ගැනීම සුදුසු',
  'Add garlic often when you cook.': 'ආහාර සකස් කිරීමේදී සුදුළූනු නිතර භාවිත කරන්න',
  'Watch for changes in your weight.': 'ඔබේ බර වෙනස්කම් ගැන සැලකිලිමත් වන්න',
  'Have 2 to 3 healthy snacks as well as the 3 main meals.': 'ප්‍රධාන ආහාර 3 ට අමතරව සෞඛ්‍යසම්පන්න සුලු ආහාර 2-3 ක් ගන්න',
  'Avoid cooking with a lot of oil. Bake, grill or microwave instead.': 'ආහාර සකස් කිරීමේදී තෙල් භාවිතා කිරීමෙන් වළකින්න',
  'Exercise regularly for about 45 minutes: brisk walking, jogging, swimming or cycling.': 'නිත්‍ය ව්‍යායාම වැදගත් (විනාඩි 45 පමණ)',
  'Manage stress. It can affect your blood sugar level.': 'ආතතිය කළමනාකරණය ඉතා වැදගත්',
  'Sleep well. Lack of sleep can increase insulin resistance.': 'හොඳ නිද්‍රාවක් ලබා ගන්න',
  'Some details below are only in English.': 'පහත ඇතැම් විස්තර ඉංග්‍රීසියෙන් පමණි.'
};
const SI_MEALS = ['උදේ ආහාරය', 'පෙරවරු කෙටි ආහාරය', 'දිවා ආහාරය', 'සවස කෙටි ආහාරය', 'රාත්‍රී ආහාරය', 'නින්දට පෙර', 'අලුයම ආහාරය', 'රාත්‍රී ආහාරයට පෙර'];
const SI_FREQ = ['සෑම දිනකම', 'සතියකට දින 5ක්', 'සතියකට දින 4ක්', 'සතියකට දින 3ක්', 'සතියකට දින 2ක්', 'සතියකට වරක්', 'සති දෙකකට වරක්'];
const SI_UNITS = { cup: 'කෝප්ප', glass: 'වීදුරු', tbsp: 'මේස හැඳි', tsp: 'තේ හැඳි', g: 'ග්‍රෑම්', ml: 'මිලිලීටර්', piece: 'කැබලි', whole: 'සම්පූර්ණ', slice: 'පෙති', matchbox: 'ගිනි පෙට්ටියක ප්‍රමාණයේ කැබලි', handful: 'අහුරු' };
const SI_PREPS = { as_is: 'එලෙසම අනුභව කරන්න', baked: 'බේක් කළ', boiled: 'තැම්බූ', curry: 'හොදි', deep_fried: 'ගැඹුරු තෙලේ බැදි', fried: 'බැදි', grilled: 'ග්‍රිල් කළ', juice: 'යුෂ', mallung: 'මැල්ලුම්', mashed: 'පොඩි කළ', milk_rice: 'කිරිබත්', omelette: 'ඔම්ලට්', pittu: 'පිට්ටු', porridge: 'කැඳ', raw_fruit: 'නැවුම් පලතුරු', raw_salad: 'අමු සලාද', roasted: 'බැදපු (තෙල් නැතිව)', roti: 'රොටි', sambol: 'සම්බෝල', sour_curry: 'ඇඹුල් තියල්', steamed: 'හුමාලයෙන් තැම්බූ', stir_fried: 'ඉක්මනින් බැදි', tempered: 'තෙල් දාලා', toasted: 'ටෝස්ට් කළ', soup: 'සුප්', drink: 'පානය කිරීමට' };
const SI_ALLERGENS = { peanut: 'රටකජු', 'tree nuts': 'කජු වැනි ඇට වර්ග', sesame: 'තල', milk: 'කිරි', egg: 'බිත්තර', fish: 'මාළු', wheat: 'තිරිඟු', coconut: 'පොල්', shellfish: 'ඉස්සෝ, දැල්ලෝ', soya: 'සෝයා' };
const SI_MONTHS = ['ජනවාරි', 'පෙබරවාරි', 'මාර්තු', 'අප්‍රේල්', 'මැයි', 'ජූනි', 'ජූලි', 'අගෝස්තු', 'සැප්තැම්බර්', 'ඔක්තෝබර්', 'නොවැම්බර්', 'දෙසැම්බර්'];
export const LANGS = [['en', 'English'], ['si', 'සිංහල']];
export function speak(lang) {
  const si = lang === 'si', fill = (t, v) => t.replace(/\{(\w)\}/g, (_, k) => v[k]);
  return {
    lang, si,
    t: (key, v = {}) => fill(si ? SI[key] || key : key, v),
    // Text the dietitian wrote: translated only when it is the practice's standard wording.
    own: text => si && SI[text] || text,
    pick: n => n > 1 ? fill(si ? SI['Choose any {n} of these'] : 'Choose any {n} of these', { n }) : si ? SI['Choose only one of these'] : 'Choose only one of these',
    time: t => { const [a, b] = t.split(':').map(Number); return `${a % 12 || 12}:${String(b).padStart(2, '0')} ${si ? (a < 12 ? 'පෙ.ව.' : 'ප.ව.') : a < 12 ? 'am' : 'pm'}`; },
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
