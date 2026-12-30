# Food Plan

A dietitian picks foods, portions and cooking types, then sends one link. The patient opens it on a phone. There is no server and no patient database.

- **Builder:** https://gt-nutri-life.github.io/Food-Plan/builder.html, also in the [GT Meal Plan System](https://gt-nutri-life.github.io/Meal-Plan-System/) under Plan Generation
- **Patients** open the link they are sent. They never need the portal or an account.

**Not ready for patients.** Nothing in the food list is approved yet. Until it is, every plan says "Test version. Do not follow this plan."

## What it does

| Dietitian | Patient |
|---|---|
| Plans in the practice's own format: timed meals from early morning to bedtime, several options for each meal, preparation, notes and guidelines | Each meal with its time and options, how to prepare it, notes and guidelines |
| Rice and curry builder with 87 cooked dishes, ready-made meals, and the full standard plan in one tap | "Choose any 2 of these" for curries, fruits and other swaps |
| A4 plan to print or save as PDF, with patient details that stay on the dietitian's device | The same A4 plan without patient details |
| Opens plan files saved by the Meal Plan Generator | |
| Allergy and condition warnings on every food and again before sending | Recommended, sometimes and do-not-eat foods, by meal |
| Daily limits for potassium, sodium, carbohydrate and energy | Portion pictures, food photos and cooking steps |
| Copy a meal, undo, saved plans, encrypted backups | Daily ticks, shopping list and meal reminders for the phone's calendar |
| Send by WhatsApp, link or QR code, with an optional passcode | Larger text, dark mode, print or PDF, works offline after the first visit |
| Signed plans that nobody else can make | English, and Sinhala once it is checked |

## Before real patients use it

1. **Create the signing key.** In the builder, open **Setup**, type a key password of 12 or more characters and choose **Create signing key**. Keep the downloaded key file and its password safe. Without them, plans cannot be sent from another device.
2. Fill in the practice details, then choose **Download config.json** and upload it to the `data` folder on GitHub. From then on, patients' phones refuse any plan that this key did not sign, including links sent earlier.
3. **Approve the foods** (below).
4. Ask a native reader to check the Sinhala, then tick the box in Setup and publish `config.json` again. Until then Sinhala shows only on test plans.
5. Confirm the reuse terms of the food tables (see Sources).

## Approve foods

1. In the builder, open **Library** and choose **Not approved only**.
2. Check the text and the cooking steps, rate the food for all four conditions and tick the approval box.
3. Choose **Save and open next** to go through the list.
4. Choose **Download foods.json** and upload it to the `data` folder on GitHub.

Approvals reach patients only after step 4. Do this on one device, or the last upload overwrites the other person's changes.

## Photos

65 of the 201 foods have a photo. They come from Pexels ([licence](https://www.pexels.com/license/)). Foods without one show their first letter. Photos go in `photos/`, named by food `id`. For a photo from someone else, record its author and licence as `credit` in `data/foods.json`; `credits.html` then lists it.

To add one, choose a photo for the food in the Library. The app downloads a small `.webp` file. Upload it to the `photos` folder, then publish `foods.json` again. Use photos you took yourself.

## Privacy and security

- The plan is stored in the part of the link after `#`, which browsers do not send to the web server.
- Without a passcode, anyone who has the link can read the plan. It is encoded, not encrypted.
- With a passcode it is encrypted (AES-256-GCM, key from PBKDF2-SHA-256 with 600,000 rounds). A weak passcode can still be guessed, so use a long one.
- Signatures are ECDSA P-256. The private key stays in the dietitian's browser and cannot be read back out of it. Only the public half is in `data/config.json`.
- Anyone can open the builder page. That is safe only after the signing key is published, because plans made elsewhere are then refused.
- If cooking tips are included, the link carries one letter for each condition (k, d, b, w). Untick that box to leave them out.
- A sent plan cannot be changed or withdrawn. It stops showing as current after its end date. Send a new one.
- Saved plans stay in the browser unencrypted. Use a device lock, and do not use patients' full names. Backup files are encrypted.
- Plan data is not read from or written to the portal's client record.

## Known gaps

- 37 foods have no photo, mostly Sri Lankan vegetables and dishes. We found no photo that clearly showed the right one.
- Cooking steps for every item except star fruit are drafts. The dietitian must check each one before approving the food.
- Potassium totals leave out foods with no known portion weight or cooked value, and say so.
- Sodium figures do not include salt added while cooking.
- The Sinhala covers the page's own words and food names. Cooking steps, notes and tips stay in English.

## Publish on GitHub Pages

**Settings > Pages**, branch `main`, folder `/ (root)`. The address is case-sensitive: `/Food-Plan/`. The portal page loads this site from that address, so keep the repository name.

To try it on a computer, run `python -m http.server` in the folder above this one and open `http://localhost:8000/Food-Plan/builder.html`. Opening the files by double-clicking does not work, because browsers block it.

## Change the code

Plain HTML, CSS and JavaScript, with no build step. The portal has only a doorway page (`apps/food-plan/index.html`) that loads `css/app.css` and `js/builder.js` from here, so changes here reach both. When you change files, raise the version in `sw.js`. The lists at the top of `js/core.js` are part of the link format: add to the end, never reorder, or old links will show the wrong thing. The same goes for `STANDARD` and `CONSIDER` there, because a link stores only the number of a standard text. The ready-made meals are in `js/presets.js` and the A4 plan is in `js/sheet.js`. For the same reason, never change a food's `code`.

## Sources

Nutrient ranges come from the Indian Food Composition Tables 2017, the Food Composition Table for Bangladesh, USDA Standard Reference 28, and values cited by the Nutrition Society of Sri Lanka. **Confirm the reuse terms for the Indian and Bangladeshi tables.** Portions follow the Ministry of Health Food-Based Dietary Guidelines handbook. The star fruit warning follows the National Kidney Foundation. Cooking steps and tips are drafts for the dietitian to check.

Fonts: Outfit, Playfair Display and Yaldevi, SIL Open Font License (licence files in `fonts/`). QR codes: qrcode-generator by Kazuhiko Arase, MIT licence.
