# Food Plan (prototype 0.1)

A dietitian picks foods, portions and cooking types, then sends one link. The patient opens it on a phone. There is no server and no patient database.

**Not ready for patients.** Nothing in the food list is approved yet. Until it is, every plan says "Test version. Do not follow this plan."

## Put it on GitHub Pages

1. Unzip the file.
2. On GitHub, create a new public repository, for example `food-plan`.
3. Choose **Add file > Upload files** and drag in everything from inside the `food-plan` folder. `index.html` must sit at the top level.
4. Go to **Settings > Pages**. Under **Branch**, choose `main` and `/ (root)`, then **Save**.
5. After a minute or two, open `https://YOUR-NAME.github.io/food-plan/builder.html`.

Opening the files by double-clicking does not work, because browsers block it. To try it on a computer, run `python -m http.server` in this folder and open `http://localhost:8000/builder.html`.

## Set the contact button

Edit `data/config.json`. Put the WhatsApp number in `whatsapp_number` with the country code, for example `94771234567`. Leave it empty to hide the button. The same file holds the name and registration shown to patients.

## Approve foods

1. In the builder, open **Library** and choose a food.
2. Check the text, rate it for all four conditions, tick the approval box and choose **Save food**.
3. Choose **Download foods.json**.
4. On GitHub, upload that file into the `data` folder to replace the old one.

Approvals reach patients only after step 4. Do this on one device, or the last upload overwrites the other person's changes.

## Add photos

In the Library, choose a photo for a food. The app downloads a small `.webp` file. Upload it to the `photos` folder, then publish `foods.json` again. Use photos you took yourself.

## Privacy and security

- The plan is stored in the part of the link after `#`, which browsers do not send to the web server.
- Without a passcode, anyone who has the link can read the plan. It is encoded, not encrypted.
- With a passcode it is encrypted (AES-256-GCM, key from PBKDF2-SHA-256 with 600,000 rounds). A weak passcode can still be guessed, so use a long one.
- If cooking tips are included, the link carries one letter for each condition (k, d, b, w). Untick that box to leave them out.
- A sent plan cannot be changed or withdrawn. Send a new one.
- **Anyone can open the builder page and make a plan that carries the dietitian's name.** Links are not signed yet. Add signing before real patients use this.
- Saved plans stay in the browser unencrypted. Use a device lock, and do not use patients' full names. Backup files are encrypted.

## Known gaps

- 16 of 102 items have draft cooking steps. The rest need writing in the Library.
- Potassium totals leave out foods with no known portion weight or cooked value, and say so.
- Sodium figures do not include salt added while cooking.
- English only. Sinhala names need checking by a native reader.

## Change the code

Plain HTML, CSS and JavaScript, with no build step. When you change files, raise the version in `sw.js`. The lists at the top of `js/core.js` are part of the link format: add to the end, never reorder, or old links will show the wrong thing. For the same reason, never change a food's `code`.

## Sources

Nutrient ranges come from the Indian Food Composition Tables 2017, the Food Composition Table for Bangladesh, USDA Standard Reference 28, and values cited by the Nutrition Society of Sri Lanka. **Confirm reuse terms for the Indian and Bangladeshi tables before you make the repository public.** Portions follow the Ministry of Health Food-Based Dietary Guidelines handbook. The star fruit warning follows the National Kidney Foundation. Cooking steps and tips are drafts for the dietitian to check.

Font: Yaldevi, SIL Open Font License (`fonts/OFL.txt`). QR codes: qrcode-generator by Kazuhiko Arase, MIT licence.
