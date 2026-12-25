# Finance Ledger — GitHub-ready source

Personal finance ledger for desktop/mobile web, installable PWA and Android (Capacitor). Application ID: `com.rkm.financeledger.app`. Keep that ID unchanged when updating an existing installation.

## 1. Before uploading

1. Export a **JSON backup** from the installed app; keep it somewhere private. Excel is useful for editing and reporting, but JSON is the complete ledger backup.
2. Extract this archive. Upload the **contents** of `FinanceLedger-main/` to the root of your existing GitHub repository, including the hidden `.github/` folder and `.gitignore`. Do not upload a ZIP as the app source or nest a second project folder.
3. Configure the build secrets below before committing the clean source. Delete obsolete tracked files listed in the separate audit report. Removing them from the new archive alone does not remove them from GitHub.
4. Keep the old archive privately until the new app is built, tested and your data is restored. Do not upload the old debug key, old OAuth credential, backups, APKs, AABs, or `node_modules/`.

### GitHub Actions secrets and variables

In your repository, open **Settings → Secrets and variables → Actions**.

| Name | Where | Purpose |
|---|---|---|
| `PRIVATE_DEBUG_KEYSTORE_BASE64` | Secret (required for test APKs) | Base64 of the **same debug signing key** used for the previously installed APK. |
| `GOOGLE_DEVICE_CLIENT_SECRET` | Secret (optional) | Required for Android Google Drive sign-in using the existing device flow. |
| `GOOGLE_DEVICE_CLIENT_ID` | Variable (optional) | Override the existing public device OAuth client ID if changed. |
| `GOOGLE_WEB_CLIENT_ID` | Variable (optional) | Override the existing public web OAuth client ID if changed. |
| Production signing and Play secrets | Secrets | See `PLAY-STORE-GUIDE.md`. |

**Preserve the APK signing identity.** If the previous APK used the bundled `resources/debug.keystore`, take that exact file from the earlier private archive, not from this repository. If it used your own signing key, use that original key instead. On macOS you can run `base64 -i /path/to/debug.keystore | pbcopy` and paste the clipboard into the GitHub secret. On Linux, use `base64 -w0 /path/to/debug.keystore` privately. The test workflow expects the debug keystore's usual `androiddebugkey` alias and `android` store password. Never paste keys or credentials in chat, commit them, or use a debug key for production. A different signing key cannot update the previous APK in place.

**Android Drive:** the repository source contains no device client secret. The Android build injects the configured value only on the CI runner; web deployment does not receive it. Without the secret the Android Drive sign-in is unavailable, but guest/local usage and Excel/JSON backups still work. A bundled device-flow credential is still inspectable inside a built APK; injection protects the source repository, not the distributed binary. If credentials or the test key were previously public, removing a file does not erase old commits/releases. Review exposure, rotate credentials as appropriate and keep production signing separate. Configure the web OAuth authorized JavaScript origin for the actual HTTPS host; public client IDs are already retained.

## 2. Build and deploy

| Target | GitHub Actions workflow | Result |
|---|---|---|
| Web / PWA | Publish web version (GitHub Pages) | HTTPS site from `www/`; enable Pages using GitHub Actions as the source. |
| Android test | Build Android APK (for your own phone) | `FinanceLedger.apk` (Lite) and `FinanceLedger-Full.apk` (notification capture). |
| Production Play | Release to Google Play | Signed AAB; manual dispatch or version tag, with production secrets configured. |

Push to your existing main/master branch or run the relevant workflow manually. The APK and Pages workflows regenerate branding assets, stamp the build/cache ID, validate the project and then build or deploy. A fresh GitHub build is required after changes. Do not uninstall an installed app merely to force an update; export JSON first and confirm package/signing compatibility.

### Local development

Requirements: Node 22+, Java 21 and Android SDK for Android; Python 3 with Pillow for generated branding.

```bash
npm install
python3 -m pip install Pillow
npm run assets
npm run verify:source
npm run apk
npm run aab
```

The local build uses your standard local debug key. To reuse the same key on a clean machine set `FINANCE_DEBUG_KEYSTORE_PATH` to your private key file before the build. The script will not overwrite a differing existing local key. For a private Android build needing Drive, run `node scripts/inject-google.js` with credentials supplied in the environment **only in a private build copy**; never commit the resulting HTML. Normal `npm run verify` checks the locally built source while `npm run verify:source` additionally verifies there is no embedded Android credential or debug key in the GitHub source.

To preview the web app locally, serve `www/` using a local HTTP server (e.g. `python3 -m http.server 8080 --directory www` from the root). Chrome's install option is available on supported secure origins. For web Google sign-in use the configured HTTPS origin.

## 3. Current app features

- Dashboard: selected month/year metrics, financial summaries and Graphs & Analytics, selected-row highlights, all-time balances, eight all-years tiles in a 4×2 desktop grid.
- Desktop: click the sidebar logo to toggle expanded/compact mode; collapsed tabs and Add use transparent hover. The mobile layout and bottom navigation remain separate. Light, Dark and System settings are supported.
- Transactions: date grouping option, filters, editable entries, calculation expressions, repeating categories, cashflow, and card/inbox approvals. Numeric fields accept decimals. Inbox notifications require explicit permission and only work in the Full Android build.
- Salary: use Update current salary or Add month; edit Description, Monthly and Annualized. The two amounts are linked. Select Add, Deduct or CTC only for custom components; remove standard or custom rows with ×. Restore standard rows when needed. Standard labels/amounts are editable and their established calculation categories stay fixed. Removed rows contribute zero; the editor requires at least one positive cash earning before saving. The saved salary revision can take effect later and retain the one-off bonus from a previously recorded month. The automatic Salary-to-Transactions option uses monthly take-home.
- Excel: export, edit valid inputs and import. Keep original column headings. The FL Custom Salary Rows worksheet takes Record (Month/Revision), Effective month, Description, Treatment and Annualized amount. Monthly is calculated; matching parent records are required. Removed standard components persist in the corresponding salary tables; the stored component keys are metadata. An edited nonzero numeric amount restores a previously removed standard row on import. Older Excel files keep matching saved custom/removed metadata where the new columns/sheet are absent. Invalid recognized input blocks import, and a local recovery checkpoint is saved before successful replacement.
- Security/settings: guest or Google sign-in, optional app lock with PIN/biometric fallback, local/Drive backup, import recovery, settings and help. Never rely on a browser cache as a backup.

## 4. Project map

| Path | Purpose |
|---|---|
| `www/` | Single application HTML, manifest, service worker, PWA icons, privacy page |
| `.github/workflows/` | Pages, test APK and signed Play release |
| `scripts/` | Generate branding, configure native sources, version/cache stamp, verify, local build and optional Drive setup |
| `resources/android/java/` | Native notification and biometric bridge |
| `resources/android/res/` | Required native XML resources; launcher PNGs are generated during builds |
| `assets/images/logo.png` | Branding source for regenerated icons |
| `docs/privacy-policy.html` | Published privacy-policy alias; maintained in parity with `www/privacy.html` |
| `package.json`, `capacitor.config.json` | Dependency, build and native app configuration |
| `INTER-LICENSE.txt` | Required license for embedded Inter font |

The separate audit report records deleted files, changed files, preserved dependencies and verification limits. Old screenshots and the historical Word manual are not required by any build. Use fresh screenshots and the current source text for Play Console. Run the relevant GitHub workflow, verify the installed APK and web layout, and confirm backups and Drive sign-in on your actual devices before a release.
