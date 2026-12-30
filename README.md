# Finance Ledger — GitHub-ready source

Personal finance ledger for web, PWA and Android (Capacitor). Application ID: `com.rkm.financeledger.app`. Keep that ID unchanged when updating an existing installation.

## 1. Before uploading

1. Export a private **JSON backup** from the installed app; Excel is for editing/reporting.
2. Extract and upload the **contents** of `FinanceLedger-main/` to your existing repository root, including `.github/` and `.gitignore`. Do not upload the ZIP or nest the folder.
3. Configure secrets before committing. Remove old tracked APK/AABs, keys, generated builds and historical manuals; uploading clean source does not delete old files.
4. Keep the old archive privately until tested. Never commit keys, secrets, backups, APKs/AABs or `node_modules/`.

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

Push to your existing main/master branch or run the relevant workflow manually. All three workflows regenerate branding, check public-source safety/build-cache parity, run the offline Excel, Drive and form-privacy regression suites, then stamp and validate the packaged assets again after OAuth configuration. This means an updated HTML can trigger a build without manually editing the cache name. Run a fresh build after changes. Export JSON and confirm package/signing compatibility before uninstalling.

### Local development

The original rupee/logo master stays in `assets/images/logo.png`; all PWA/Android/Excel logos derive from it. Excel embeds the exact 192px app/PWA PNG on every generated sheet, with no network fetch or currency-symbol fallback. `npm run assets` regenerates icons and synchronizes the content-versioned logo URLs. The normal CI workflows then stamp the service worker. Installed browsers/launchers may refresh their icon on their own schedule; back up before any reinstall.

Stamp after changing web files; the local content hash detects uncommitted edits as well. If deploying files manually, upload the stamped HTML and service worker together.

Requirements: Node 22+, Java 21 and Android SDK for Android; Python 3 with Pillow for generated branding.

```bash
npm install
python3 -m pip install Pillow
npm run assets
node scripts/stamp-build.js www
npm run verify:all
npm run apk
npm run aab
```

The APK build uses your local debug key. On macOS/Linux, prefix the APK command with `NOTIF_CAPTURE=0` for Lite. Use the signed production workflow for Play AABs. To reuse the same key on a clean machine set `FINANCE_DEBUG_KEYSTORE_PATH` to your private key file before the build. The script will not overwrite a differing existing local key. For a private Android build needing Drive, run `node scripts/inject-google.js` with credentials supplied in the environment **only in a private build copy**; never commit the resulting HTML. Normal `npm run verify` checks the locally built source while `npm run verify:source` additionally verifies there is no embedded Android credential or debug key in the GitHub source.

Preview: `python3 -m http.server 8080 --directory www` from the root. Use a supported secure origin for Chrome installation and the configured HTTPS origin for Google sign-in.

## 3. Using the app

See **Settings → How to use this app** for the full guide.

- **Unfinished forms:** Clicking outside an editable popup, pressing Back or Escape keeps its draft in memory. Reopen the same form (same record where applicable) to recover input values, calculator expressions, dynamic salary rows and selected options. Cancel/Skip or a successful Save/Delete discards the corresponding draft. Drafts do not enter the saved ledger, Excel, JSON or Drive. Logout, restart/reload, or successful ledger replacement clears drafts to avoid mixing accounts or stale record IDs. Password/PIN, file pickers and destructive confirmations are excluded.

- **Dashboard:** choose year/month; tap tiles, table dates/amounts or category rows to filter Transactions. Balance and ratio tiles show all types. Overall Balance and Running net include earlier entries through the period end; Given/Received are separate filters. Tables use transparent data rows, bold current-period markers and green hover. Monthly and annual trend charts share three bars plus one balance line and a bounded desktop chart size.
- **Navigation:** desktop sidebar expands on hover; click the logo to pin/collapse. Mobile uses bottom tabs. Use + Add transaction or the draggable floating +. Choose your tabs starts with all optional tabs checked; Save & continue enables them. Skip leaves them off. Settings retains the screenshot-approved account and Google Drive Sync card with Log out on the right. The separate User profile card provides Name, Currency symbol, Monthly income target and Save profile.
- **Transactions:** choose All, Cashflow, Expense, Income or Investment. Search, sort, group by date, copy, edit or delete. Focusing a zero amount selects it for immediate replacement; other fields and calculator expressions stay untouched. Set category availability to Income, Expense, Investment or Expense+Income in Budget & Categories; shared categories keep expense budgeting. The + Add category button sits beside the Remaining budget. Cashflow automatically sets Category. Enter “Given Ram”, “Received Ram”, “Given to Ram” or “Received from Ram” in optional Description to fill direction and Person; a name alone fills Person and still requires a direction. Alternatively select both fields manually. Its + Add transaction button opens the shared transaction form with Cashflow selected. Person → Add new opens the person list; Add then Done restores the draft and selects the new person. Net zero may include offsetting balances; check individual people. Full Android supports optional notification capture; Lite and web do not.
- **Salary:** edit descriptions, amounts and Add/Deduct/CTC-only treatment, reorder or delete rows, or add custom rows. Editable salary zeros are blank with a zero placeholder; entering an amount needs no deletion. Blank inputs count as zero. Click Clear amounts / All rows once to clear amounts; twice quickly to remove editable rows with confirmation (draft only until Save). CTC-only Monthly and gray subtotals are calculated; use Annualized to edit CTC-only amounts. Desktop salary editors use a wider window with compact fields and treatment controls; on phones swipe the salary table to access row controls. In-hand = cash earnings − deductions; annual gross compensation includes company PF, annual total compensation adds annual incentive, and CTC adds other benefits. One-off bonuses are not multiplied by 12.
- **Google Drive sign-in:** If Drive already contains `Finance_Ledger_Sync.json`, choose **Import from Google Drive** or **Later**. On initial sign-in there is no local-overwrite option; returning users go straight to Dashboard, skipping Welcome, profile setup and optional-tab setup. Import restores the saved ledger and preferences after creating a verified local recovery backup. Later leaves both copies unchanged and pauses automatic sync, including on reopening; choose Settings → Sync now when ready to import. New Google and guest users retain onboarding. Actual conflicts on already linked devices still allow deliberate local or Drive selection.
- **Input privacy:** All editable financial and text fields request browser autocomplete off and obtain a new form-field name each time they are created. App-managed category, person, payment and other select controls still use the ledger. Log out, Clear everything, and local reset remove unsaved drafts, prior search/filter/selection state and the temporary Excel export buffer, and rotate the form-history namespace. Device presentation preferences such as date grouping and theme remain. Android WebView opts out of system autofill (API 26+) or suppresses legacy form saving on older versions. Existing browser or keyboard history is controlled outside FinanceLedger; clear old autofill suggestions from the browser/device if they persist.
- **Backup:** JSON restores the full ledger including Inbox, not device PIN, theme or sign-in. Excel provides editable reports. Review validation, duplicates and balance preview; imports require a verified local recovery backup. Export external JSON before logout, clearing data or upgrading.

### Excel and compatibility

The export has five app sheets: Dashboard, Transactions, Cashflow, Salary and Settings. Salary contains monthly pay, custom components, earlier-year totals and stored revisions, with links to each section. Unused legacy salary fields and description/treatment/order metadata are hidden, not deleted, to protect round-trip imports. The older Salary Details, FL Custom Salary Rows and salary fields in older Settings sheets still import. Edit custom Annualized against the parent Month/Revision; Monthly is calculated. Keep section titles, headers, real dates and metadata. Company PF and Other Deduction remain independent.

Choose Type before Category in Transactions. The dropdown reads the live Settings category table: Income, Expense and Investment use independent, type-specific lists; shared categories are included only for their selected scopes. The four category choices are Income, Expense, Investment and Expense+Income. Expense+Income is shared only by Income and Expense. Cashflow → automatically selected Cashflow (fixed on the web). Categories added or retyped in the prepared Settings rows automatically update the dropdown on recalculation. Expense-enabled scopes alone contribute to budgets and recurring expense entries. The Category dropdown in the app has a single Manage categories option: tap Manage on a row to edit or delete it; the final button is Done when empty or Add & done when a new category is entered. For older data, Both and All become Expense+Income; Expense + Investment becomes Expense, and Income + Investment becomes Income. Existing transactions and their category names are preserved, as are expense budgets. For new Investment entries, select or add an Investment-only category. Fresh accounts include Other Investment. Grey means not applicable; red means review the selected category after a Type or category change. New marked workbooks reject incompatible new type/category pairs on import; original exported pairs remain valid for historical compatibility even after a category is renamed, removed or retyped. If Settings is omitted from a marked workbook, current app categories are used. Older workbooks retain prior import compatibility. The marker and original pairs are hidden technical metadata, not security controls. For a newly prepared Excel row, Type = Cashflow fills Category automatically through a hidden formula. Excel cannot dynamically restore a formula after a user overwrites the same cell; when converting an existing manually categorized row to Cashflow, choose Cashflow from the dropdown. Import normalizes Cashflow categories in new marked workbooks. When converting from Cashflow, choose a valid category and clear manually entered direction/Person. In a fresh export, prepared Cashflow and Person cells use hidden formulas for explicit Given/Received shortcuts. An ordinary Description stays separate from Person in Excel. The Person dropdown lists the existing ledger people alphabetically (as of export); select one, or type a new name and accept the Excel warning. Manual edits replace these formulas; clear or correct conflicting shortcut text and manually complete any missing values. Re-export to restore autofill and refresh the person list. Import recomputes generated formula fields from Description, even if their cached values are stale.

Required transaction inputs: Type, calendar Date, numeric Amount, Description and matching Category (Income/Expense/Investment); Cashflow instead requires Given/Received and Person, with automatic Category. Description is optional and supports shortcuts: “Given Ram”, “Received Ram”, “Given to Ram” or “Received from Ram” fill both fields. A bare name fills Person in the web app; in fresh Excel exports, select or type it in Person instead. Enter missing fields manually; direction is never inferred from amount signs. A full shortcut conflicting with a manually selected direction or person is rejected. The saved description is generated from the resolved fields. Payment and Notes are optional. Explicit zero/signed amounts retain existing behavior. Web Save/Move checks the fields, while Excel stops invalid edits and highlights missing required cells in started rows. Blank prepared rows remain unaffected. Excel deletion/paste can bypass native validation, so new workbooks revalidate on import, preserving unchanged historical records with blank descriptions. To remove an incorrect transaction, set its Row action (visible after Calculation expression) to Delete. This excludes it from workbook reports and from the next import; set Keep or leave the action blank to restore it before import. Do not physically delete entire worksheet rows, because hidden person/category metadata shares those rows. Upgrade the app before importing this new-format workbook; older builds do not understand Row action.

Transactions stores Given as negative and Received as positive in Excel. Cashflow direction and Person are only applicable to Cashflow; otherwise these cells are grey, dependent validation blocks ordinary non-Cashflow input, and import rejects conflicts even if pasted. If changing Type, clear both fields. Macro-free protection cannot dynamically lock individual input cells or prevent all pastes. Older signs are normalized on import without changing internal ledger accounting. Currency amounts display two decimals. Amount sign/color formatting follows edits to Type and Amount in existing and new rows. Expense category and Cashflow person reports use literal, case-sensitive names (including *, ?, ~ and comparison characters), matching the web app. Cashflow person totals use direct, equally sized signed SUMPRODUCT ranges to avoid a nested-array #VALUE! issue reported in Excel; Given and Received each sum absolute amounts regardless of the input sign. Re-export after updating to refresh formulas in existing workbooks.

Choose the year directly on Dashboard (C3), or year/month in Settings → Budget period (G12/G13) for the budget. Both lists use distinct transaction-date years and recalculate when dates are edited in Excel (modern Excel/LibreOffice); no speculative future years are offered. Current year is used only when there are no entries. On the web, the current year is preferred when present, otherwise the latest recorded year. Excel selectors are independent, and reporting selections are not imported. All generated sheets hide formulas using password-free worksheet protection: edit unlocked cells and prepared blank rows, or Review → Unprotect Sheet for structural edits. This is not confidentiality protection. Microsoft Excel is recommended for editing dynamic dropdowns. LibreOffice recalculates the helper formulas, but saving as XLSX may remove dependent validation rules (including year and Cashflow lists). Re-export from the app for a fresh Excel workbook. The Top Categories chart uses horizontal bars like the web app; monthly and annual charts retain three columns and a balance line. Report formulas recalculate on edits; the web app ignores calculated totals and recomputes from imported inputs. Re-export to rebuild summaries. User-added worksheets are preserved as before. Numeric dates in the recognized app tables and bank statements support Excel’s 1900 and 1904 date systems; a 1904 workbook with extra sheets is deliberately blocked to prevent shifting their dates on export. Create a 1900-date-system copy with actual dates preserved. Nonexistent bank-statement calendar dates are skipped.

Legacy salary components remain compatible, including Medical allowance, Advance statutory and Internet allowance. Matching legacy company PF or Other Deduction rows migrate to their dedicated fields without double counting. Professional tax and one-off bonus remain optional.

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

Keep all project files, including the hidden `.github` folder. Run `npm run verify:all` to check repository source safety plus the offline Excel model/import, mocked Google Drive, and form-privacy regression suites; individual checks are `npm run verify:excel`, `npm run verify:drive` and `npm run verify:privacy`. The same regression suites run automatically before Pages, APK and Play Store packaging, and during local APK/AAB preparation. They make no network requests and require no account credentials or real ledger. After deploying, test the actual web/Android install, Drive sign-in, recovery, Excel editing and notifications before release.
