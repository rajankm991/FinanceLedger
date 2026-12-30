# FinanceLedger — Developer Maintenance Guide

**Baseline:** FinanceLedger-GitHub-Ready-Full-Audit.zip  
**Build:** local-5a4607465433  
**Date:** 28 December 2026  
**Application ID:** `com.rkm.financeledger.app`

This guide is for anyone maintaining or extending FinanceLedger. It explains what each source file does, why it exists, where to make changes, which related code must be updated, and how to test the result. Place this guide alongside the repository's README if desired; it is documentation, not a runtime dependency.

> **Change policy:** Preserve existing user data, financial calculations, import compatibility, security, and desktop/mobile functionality unless the requested feature explicitly requires a change. Make the smallest maintainable change. Never replace the working app with a new design just to fix one feature.

## 1. Architecture and technology

| Component | Technology | Reason / responsibility |
|---|---|---|
| Main application | HTML, CSS, vanilla JavaScript in `www/index.html` | A single web codebase runs in a browser, installed PWA and Android WebView. Rendering uses HTML strings and inline handlers. |
| Financial calculations | JavaScript functions | Ledger, salary, Cashflow, category aggregation and reports have shared calculation rules. |
| Charts | Inline SVG | Offline-capable charts; no chart CDN required. |
| Web storage | Browser localStorage; selected sessionStorage | Local-first ledger and device preferences. Browser/PWA and Android installations can have separate stores. |
| Excel | In-app OOXML/ZIP writer and reader | Native .xlsx reports and editable tables without a required online spreadsheet service. |
| Statements | Excel/CSV/paste parsers and embedded PDF.js | Converts transaction data to Inbox entries for review. |
| PWA | Web manifest and service worker | Installable web app with an offline static app shell. |
| Android | Capacitor 8 and native Java plugins | Reuses `www/`; native biometric lock, notification capture, Back handling and platform integrations. |
| Cloud | Google OAuth + Drive API | Optional Google sign-in and ledger synchronization; Guest works locally. |
| Build | Node.js scripts, Python/Pillow, Gradle, GitHub Actions | Consistent icons, native files, verification, cache version and signed packages. |

**Data flow:** UI / import / native Inbox → validation → guarded mutation of state `S` → `save()` → rendering + optional Drive synchronization.

There is no separate production application server or SQL database in this ZIP. Do not introduce one, split the monolith, or replace the Excel implementation unless deliberately agreed. External sign-in and sync need network access.

## 2. Complete file map — all 34 existing source files

The paths below are relative to the extracted `FinanceLedger-main/` repository root. All are retained in this baseline. Generated output and third-party dependencies are not source files.

| # | File | Why it exists / what changes it |
|---:|---|---|
| 1 | `www/index.html` | Main application, styles, calculations, forms, storage, authentication, Excel/JSON, guide and bridges. Most app changes start here. |
| 2 | `www/sw.js` | Static web offline cache. Update when app assets/cache policy change; stamp together with HTML. Never cache OAuth/Drive or personal data. |
| 3 | `www/manifest.json` | PWA name, scope, start URL, icons, orientation, standalone mode and launch colors. Change for install identity/branding. |
| 4 | `www/icon-192.png` | Generated PWA icon, 192 px. Regenerate from logo source. |
| 5 | `www/icon-512.png` | Generated PWA icon, 512 px. Regenerate from logo source. |
| 6 | `www/icon-maskable-512.png` | Generated maskable PWA icon. Preserve its safe area for platform cropping. |
| 7 | `www/privacy.html` | Privacy policy served with web app. Change if data collection, permissions, retention or consent changes. |
| 8 | `docs/privacy-policy.html` | Matching public policy alias. Keep content in parity with `www/privacy.html`. |
| 9 | `assets/images/logo.png` | Canonical branding image for asset generation. Edit this rather than independently changing PNG outputs. |
| 10 | `INTER-LICENSE.txt` | License for embedded Inter font. Retain whenever the font is present. |
| 11 | `package.json` | Capacitor dependencies and npm commands. Change for toolchain/dependency/build-command updates. |
| 12 | `capacitor.config.json` | Native app ID, app name, `webDir: www`, Android scheme and system-bar config. Never change app ID casually. |
| 13 | `scripts/generate-assets.py` | Generates PWA/Android icon PNGs using Pillow; the HTML references the generated icon by filename. Change for generation/crop/color rules. |
| 14 | `scripts/apply-icons.js` | Applies generated launcher resources to the generated Android project. Change for native icon wiring. |
| 15 | `scripts/apply-notif.js` | Copies Java plugins/resources, registers appropriate native code and patches Android manifest. Handles Lite/Full differences, biometric permission and backup restrictions. |
| 16 | `scripts/prepare-android.js` | Local Android build orchestration: stamp, verify, create Android project when needed, apply icons/plugins, check debug key and sync Capacitor. |
| 17 | `scripts/run-gradle.js` | Runs permitted Gradle build task; supports Windows/POSIX and propagates build errors/signals. |
| 18 | `scripts/set-version.js` | Sets Android version information during CI builds. Change only for versioning requirements. |
| 19 | `scripts/stamp-build.js` | Stamps HTML build meta and service-worker CACHE to the same build ID; uses a content hash for local builds, including uncommitted edits. |
| 20 | `scripts/verify-project.js` | Validates JS/HTML, icons, manifest, cache parity, native structure and public-source credential hygiene. Extend when adding required files/invariants. |
| 21 | `scripts/inject-google.js` | Injects configured OAuth identifiers/Android device credential in controlled build copy. Never commit injected private credentials. |
| 22 | `resources/android/java/MainActivity.java` | Capacitor activity and native plugin registration. Change when adding/removing native bridges. |
| 23 | `resources/android/java/BioLockPlugin.java` | Android biometric authentication bridge. Keep PIN fallback in JS. |
| 24 | `resources/android/java/NotifInboxPlugin.java` | JS-facing notification bridge: status, permission settings, reconnect, pause/resume, peek/ack. |
| 25 | `resources/android/java/NotifListener.java` | Android notification-listener service. Native capture rules and permission behavior live here. Full only. |
| 26 | `resources/android/java/NotifStore.java` | Native queue/deduplication and capture state storage. Preserve safe delivery and logout clearing. |
| 27 | `resources/android/res/values/ic_launcher_background.xml` | Android launcher background resource; native branding. |
| 28 | `resources/android/res/xml/finance_data_extraction_rules.xml` | Android backup/data-extraction restrictions protecting local finance/auth data. Do not weaken for convenience. |
| 29 | `.github/workflows/deploy-pages.yml` | Generates/stamps/verifies and deploys web/PWA to Pages. Web build must not contain Android secret. |
| 30 | `.github/workflows/build-apk.yml` | Builds signed debug Lite/Full APKs, checks manifest difference, publishes downloads. Preserve previous signing key. |
| 31 | `.github/workflows/release-play.yml` | Builds signed production AAB and optional Play upload. Uses separate production signing secrets. |
| 32 | `.gitignore` | Excludes generated builds, dependencies, private material. Update exclusions for new generated/private files. |
| 33 | `README.md` | Developer setup, GitHub upload, current app usage and project map. Keep aligned with changes. |
| 34 | `PLAY-STORE-GUIDE.md` | Production signing, Play release and listing guidance. Update when Android release procedure changes. |

Do not commit `node_modules/`, generated `android/`, build intermediates, APK/AAB outputs, keystores, personal workbook/JSON backups, tokens or credential-injected HTML. In this project, the generated PWA icon PNGs are deliberately included.

## 3. Navigating the main HTML

Use the function/constant or style ID as the search anchor in your editor. Line numbers are approximate references from this exact baseline and will move after edits. Do not blindly append overriding CSS or wrapper functions: inspect the existing cascade, including style blocks near the end of the document.

| Approx. lines | Main area |
|---|---|
| 7–58 | Display zoom, Light/Dark/System, sidebar state, metadata, manifest |
| 59–512 | Main CSS, embedded font/initial app resources |
| 513–828 | Branding, state, migration, validation, storage, utilities, financial aggregation |
| 829–935 | SVG charts, finance trend and category bar/list helpers |
| 936–1203 | App shell, navigation, sidebar, dashboard rendering and drilldowns |
| 1204–1398 | Transactions, filters, Cashflow, row selection and copying |
| 1399–1739 | Daily Card Exp, SMS parsing, edit/convert to transaction |
| 1740–1940 | PIN, biometric, session/write authorization |
| 1945–2472 | Salary and revisions, formulas, monthly/annual editable table and row controls |
| 2473–2754 | Budget, sign-in, welcome/profile/optional tabs, Settings, guide, About |
| 2755–3118 | Common sheets, Back, dropdowns, transaction form, saving, JSON and protected import |
| 3119–3800 | Excel OOXML writer, reports, editable data sheets, export/template |
| 3801–4144 | Google Drive workbook access, OAuth, ledger sync, conflict/reconnect and status |
| 4145–4633 | Excel reader, validation, migration/application, extra sheet preservation, restore |
| 4634–5259 | Inbox, repeat expenses, approve/reject, bank statements, native notification bridge/startup |
| 5260–end | Later responsive/style layers, wrapper scripts, keyboard dropdowns, final FinTech CSS |

## 4. UI and feature change map

### Main layout, typography and navigational controls

**Session-only form drafts:** `sheetDrafts` is an in-memory Map of parked, detached sheet nodes and form-specific context. Pass a stable `sheetDraftKey(kind,id)` or `sheetDraftIds(kind,ids)` to `sheet`; call `resumeSheetDraft(key)` before initializing the form, to avoid replacing user-entered values or resetting salary arrays. Transaction and card list sub-windows reuse their parent identity. `sheetDraftContext` / `sheetDraftRestoreContext` preserve the UI context and salary standard/custom row maps. Backdrop click, Escape and Back call the preserve path; explicit Cancel/Skip and successful Save/Delete call the default discard path. `dropSheet` parks the current editable window if a different sheet replaces it. `clearSheetDrafts` clears drafts after successful logout, reset, import or Drive data replacement to avoid stale record IDs or cross-account recovery. Do not persist detached nodes, secrets, file input values, PINs or destructive confirmations. Drafts survive navigation and accidental closure within the running login session, not reload or process restart.

| Change requested | Edit / search this code | Effect and dependency |
|---|---|---|
| Colors, themes, typography | `fintech-audited-color-only`, `metro-ledger-theme`, `flSetTheme`, root CSS variables, `data-fl-palette` | Sets theme surfaces and semantic colors. Test Light/Dark/System, readable financial amounts, native system bars. Keep embedded Inter/license. |
| Display size | `uiZoomGet`, `uiZoomSet`, `uiZoomStep`, `uiZoomReset`, `web-scale-v1` | Shared layout zoom; preference is local, not ledger data. |
| Desktop sidebar | `flDesktopSidebarHtml`, `flSidebarToggle`, `data-fl-sidebar`, `fintech-sidebar-only`, `fintech-desktop-sidebar-polish`, `fintech-logo-toggle` | Logo pins/collapses sidebar; compact sidebar opens on hover/focus. No separate hamburger, duplicate desktop logo or sidebar +. |
| Mobile navigation | `auditTabsHtml`, `tabsHtml`, `mobile-app-ux-v1`, `phone-web-sync-v1` | Bottom tabs on mobile; retain touch targets and safe areas. Desktop style overrides must not break it. |
| Add transaction button | `onFab`, `initFabDrag`, `txForm`, `vLedger` | Keep Add transaction and draggable floating + functional; sidebar + was intentionally removed. |
| Shared headers / popup sheets | `topbar`, `sheet`, `closeSheet`, `dropSheet`, `form-ux-v1`, `hwBack` | Affects many pages, forms and Android/browser back. Check input focus and bottom actions. |
| Icons | `assets/images/logo.png`, `generate-assets.py`, `APP_ICON`, `flCategoryIcon`, `apply-icons.js` | Regenerate consistent web, in-app, Excel and Android branding. Category glyphs are only visual. |
| Tab defaults | `TAB_KEYS`, `tabsAsk`, `tabsPickAll`, `tabsDone`, `setTabOn`, `setTabsAll` | First-run confirmation starts all selected; Save enables selected, Skip leaves optional tabs off. Hidden tabs must keep their data. |
| Profile banner | `acct-out` / `logoutAsk` / `logoutDo` | Logout belongs at the right of the profile banner on desktop and stays reachable on mobile. Preserve logout confirmation, JSON-backup warning and local-data clearing. |
| User-facing help | `vGuide`, `vAbout`, `welcomeContent`, `welcomeFinish`, `vSettings` and README | Update help when interaction, limits, permissions or build steps change. Remove duplicate copy but keep data-loss warnings. |

Desktop styling is intended for min-width 760 px with a fine hover pointer; touch/mobile navigation must remain usable even on tablets. Initial auto sidebar expands at 1100 px. Preserve reduced-motion support. Do not change device-local settings by mutating the imported ledger.

### Dashboard, summaries and graphs

| Change requested | Edit / search | Dependency / what changes |
|---|---|---|
| KPI tiles, order and layout | `vHome`, `fintech-dashboard-only`, `fintech-dashboard-details-refinement` | Tile markup and responsive grid. All-years summary uses desktop four-by-two arrangement (8 tiles). Monthly/yearly selection must not scope all-years values. |
| Dashboard filters | `setY`, `setM`, `vHome` | Updates selected month/year and charts/summary, without changing ledger rows. |
| Financial Summaries / Graphs tabs | `vHome`, `ui.homeDetails`, `dashboard-details-visibility-fix` | Default tabular details and full-width tab control. Keep old removed overview chart/recent-transaction sections removed unless requested. |
| Annual/monthly charts | `financeTrendChart`, `chartSvg`, `vHome` | Keep comparable series: three bars and one balance line. Change both charts together; chart scales/labels/legend must agree. |
| Categories / Top Categories | `categoryBarList`, `vHome` | Vertical category lists, side-by-side when desktop; stack in narrow layouts. Check actual totals and category click scope. |
| Tile drilldown | `dashboardDrillAttrs`, `dashboardDrill`, `dashboardDrillKey` | Sets complete Transactions filter state. Never leave old search/person/date/category filters behind. |
| Table drilldown | `dashboardCell`, `dashboardSummaryRow`, `dashboardCashflowRow`, `dashboardPeriodEnd` | Actual buttons in table cells; dates, values, direction and cumulative ranges filter correctly. Keyboard activation should work. |
| Transparent data rows and hover | `fintech-transparent-tables`, `fintech-dashboard-table-drilldown` | Normal data cells transparent, green desktop hover, selected-period emphasis. Keep sticky mobile column surface and semantic selected/readonly backgrounds. |

**Drilldown contract:** Period Income/Expense/Investment/Cashflow tiles filter that type and period. Balance tiles open entries of all types. Savings rates are read-only. Both expense-to-income bars and their labels are read-only. Overall Balance/Running net totals use cumulative through-date, not just that month/year. Given/Received filter direction separately. All-years overall uses all recorded entries (the UI start date comes from the earliest recorded transaction, not a hardcoded label).

### Transactions and Cashflow

**Cashflow entry and person management:** `vLending` has the same + Add transaction action as the ledger, calling `txForm(0,'Cashflow')`; the floating + continues using `onFab`. Person → Add new and Edit list both use `customPick` / `customListForm` rather than a separate transaction form. `txSnap` and `txRestore` preserve date, type, Given/Received, person, amount expression, notes, selected payment mode and any typed new payment mode. `data-previous` preserves the prior selection when opening the list. `customListAdd` validates and saves an added person, selects them in the restored draft, and Done refreshes the amount preview. No transaction is posted until Save. Rename/delete update a selected draft person; existing protection via WRITE_ACTIONS and `save` rollback is retained. Cashflow remains a single transaction with existing sign conventions and Excel columns.

**Zero amount entry:** `selectZeroAmount` uses document-level focus and click delegation for editable decimal inputs and transaction calculator `f_amt`. A plain numeric zero is selected for replacement; nonzero values, calculator expressions, descriptions, read-only and disabled inputs remain untouched. Required amount fields keep their actual zero until the user types or pastes a replacement, preventing focus from triggering validation or autosave. This also covers dynamically rendered Inbox, card, budget and income-target controls. Keep amount inputmode and calculator support intact.

| Change requested | Edit / search | Dependency |
|---|---|---|
| Transaction fields, calculator | `txForm`, `parseAmountExpression`, `updateAmountPreview`, `saveTx`, `delTx` | Validate real dates/amounts, selection and names; preserve calculation expression when it still matches a numeric amount. |
| New transaction type or category | `TX_FILTER_TYPES`, `txTypeMatches`, `saveTx`, `agg`, `sanitize`, `xTx`, `xParse`, `xDash` | Not just a dropdown change. It affects all aggregation, storage, validation/import, filters, reports and conditional formatting. |
| Dropdown list modification | `customLists`, `customPickHtml`, `customListForm`, `catForm`, `saveCat`, `fl-keyboard-dropdowns` | Keep search, alphabetical choices, Android touch/native select and existing selected values. |
| Filters/row listing | `txFiltered`, `vLedger`, `drawTxn`, `sortTx`, `txTypeChange`, `txThroughChange`, `resetTx` | Current month default; double Reset clears dates/all filters; remember grouping preference. Do not reintroduce unwanted Income & Expense combined option. |
| Bulk row actions | `pickTog`, `pickAll`, `pickBar`, `copyForm`, `copyDo` | Maintain IDs, visible-row selection, date shift and modification lock. |
| Cashflow entries | `cfRow`, `cfSet`, `cfAdd`, `cfFix`, `attachLending`, `people`, `drawCf`, `xCf` | Given and Received share the transaction store; do not maintain a duplicate ledger. |
| Cashflow status text | `cfNetSide`, `cfPeopleHtml`, `drawCf`, `xCf` | Match app and Excel status/formatting. Net zero can mean offsetting balances, not that every person is settled. |

### Inbox, expenses, budget and repetitions

**Shared categories:** the availability field accepts Expense, Income or Both. Both is a category availability setting, not a combined transaction filter. Use `catAllows`, `catNames`, `catForm`, `saveCat`, `catQuickAdd`, `refreshCats`, `vBudget`, `recurSweep`, sanitizer, `xSet` and `xParse` together. An expense/income shared category keeps one record, one expense budget and expense-only recurrence. Do not duplicate it into two category records. Excel Settings accepts all three values and the estimated Spent and Remaining formulas count expenses only. The Budget + Add action is the fourth child of `budget-summary-row`, directly after Remaining; narrow layouts use a responsive arrangement.

| Change requested | Edit / search | Dependency |
|---|---|---|
| Inbox approval | `vInboxMerged`, `pCard`, `pApprove`, `pCommit`, `saveApprove`, `pReject` | Pending entries are not ledger entries until approved. Require direction/person for Cashflow. |
| Bulk/group approvals | `gTog`, `gBar`, `gForm`, `gDo`, `gUngroup` | Keep selection, confirmation, protection and duplicate checks. |
| Bank/SMS format | `ccMsgBlocks`, `ccMsgParseOne`, `ccMsgParse`, `parseNotif`, `stParse`, `stCols`, `stGuess` | Parse to a preview/pending record, never silently post ambiguous amounts. Test multiple real formats with anonymized examples. |
| PDF/CSV/Excel statement | `stFile`, `stPaste`, `stPdfRows`, `pdfLoad`, `stImport` | Separate statement ingestion from restoring a FinanceLedger backup workbook. |
| Daily Card Exp | `vCards`, `drawCc`, `ccSave`, `ccMark`, `ccAddTxn`, `ccFiltered` | Card log is not included in balances until posted. After Added_Txn conversion, remove the card source row only when the transaction exists; avoid double counting. |
| Monthly repeating category | `catForm`, `saveCat`, `vBudget`, `recurSweep` | Repeat date 1–31; shorter month uses last day; queue item for approval. Avoid duplicates on reload. |
| Android notification capture | `drainNative`, `niDisclosure`, `niAgree`, `pauseNativeCapture`, `niRefresh` + native Java & manifest script | Full APK only; consent, queue ack and logout clearing required. Lite/web must not pretend native capture is available. |

## 5. Core financial rules — do not change accidentally

### Ledger / balance

The source of truth is `S.transactions`. `agg(list)` returns income, expense, investment, given, received, net Cashflow, net balance, savings rate and count.

- Internally in the app, Given is stored as positive transaction amount and Received as negative. Excel Transactions exports the cash movement convention instead (Given negative, Received positive). Import accepts both conventions and derives internal signs from direction.
- Net Cashflow = Given − Received (received total here is displayed positive).
- Balance = Income − Expense − Investment − Net Cashflow.
- Savings rate = Balance ÷ Income when Income > 0, else zero.
- `S.lending` is a non-enumerable live compatibility view of Cashflow transactions; it is not an independent serialized data table.
- `money()` uses Indian number formatting and up to two decimal places. Do not round stored amounts just to format a display.
- `cfNetSide` classifies absolute balances less than 0.005 as zero; workbook status formulas and conditional formats use the corresponding bounds.

A change in sign convention or balance logic affects **both `agg` and the Excel formulas/caches**, dashboard summaries, transaction/Cashflow views, import validation, previews and historical exports. Test cross-year cumulative balances.

### Salary — record and calculation design

Salary history `S.salary` and revisions `S.salRevs` use stable component keys; editable descriptions are labels, not identifiers. Financial years run April–March. Completed salary months are shown; revisions may be scheduled ahead, applied by effective month. `salBackfill`, `salReapply` and `salSync` maintain consistency.

| Standard annexure component | Key | Default treatment / stored amount |
|---|---|---|
| Basic | `basic` | Add, monthly |
| House Rental Allowance | `hra` | Add, monthly |
| Special Allowance | `spAll` | Add, monthly |
| Conveyance Allowance | `conAll` | Add, monthly |
| Company PF | `employerPf` | CTC only, stored monthly equivalent |
| Annual Incentive | `incentiveP` | CTC only, stored monthly equivalent |
| Company benefits (medical, accident, life) | `medIns` | CTC only, stored annual |
| Indicative Gratuity | `gratuity` | CTC only, stored annual |
| Employee PF | `pf` | Deduct, monthly |
| Other Deduction | `otherDeduct` | Deduct, monthly |

All editable components can change description, treatment, amount, order or be removed. Calculated subtotal rows are not ordinary editable components. CTC-only Monthly is readonly/gray; Annualized is the authoritative input. Standard non-CTC recurring amounts convert with factor 12. One-off bonus `incentive` uses factor 1. Custom rows store `{description, kind, annual}`; monthly equivalent is derived. Preserve `descriptions`, `salaryTreatments`, `extraSalaryRows`, `removedSalaryRows`, `salaryRowOrder` metadata in storage and imports.

Retired standard rows `medAll`, `advStat`, `internet` are hidden from new standard format, but existing historical rows must remain usable. Optional `proTax` and `incentive` are not standard defaults. Legacy missing employer PF may be inferred from employee PF only for a compatible old record; use explicit independent fields in new records.

**Calculation functions** (search these stable anchors, not labels):

| Function | Actual role |
|---|---|
| `salKind`, `salMonthlyValue`, `salKindAmount`, `salFixedSum` | Treatment-aware component values; legacy conversion and annual/monthly normalization. |
| `salExtraAdd`, `salExtraDeduct`, `salExtraCtc` | Custom annual components converted to monthly earnings/deductions or annual CTC. |
| `sGross`, `sDeductions`, `sInHand` | Cash Add sum, Deduct sum and actual monthly take-home. |
| `sBase`, `sInHandRev` | Fixed annual-compensation and revision comparisons; exclude one-off bonus and legacy internet reimbursement from fixed base; revision deduction logic handles the one-off separately. |
| `sEmployerPf`, `sAnnualGrossComp` | Fixed monthly base + company PF (if CTC only), multiplied by 12. |
| `sAnnualIncentive`, `sAnnualTotalComp` | Gross compensation + annual CTC incentive. |
| `sCtcOnlyAnnual`, `sCtc` | Fixed annual base + all CTC-only annual components, including custom CTC. Employee deductions are not added to CTC just because they reduce take-home. |
| `salCalculationHtml`, `salSubtotalHtml`, `salPreview` | Display formulas and live gray subtotals; never use displayed text as stored amounts. |

Reference annexure acceptance example (approved calculation fixture): monthly Add amounts 19,650 + 16,620 + 8,387 + 8,416 = 53,073. Company PF 3,000 monthly; annual incentive 45,000, benefits 19,500, gratuity 16,183; employee PF 3,000 monthly, other deduction 0. Expected monthly in-hand 50,073; annual gross compensation 672,876; annual total compensation 717,876; CTC 753,559. Use these sample values only as a test case, never hard-code them into user records.

### Where to change salary features

- Labels or standard order: `SAL_ANN`, `SAL_MONTH`, `SAL_X_LABELS` (keep legacy Excel headers stable). Add/remove fields using stable keys.
- Treatments/defaults: `SAL_KIND_DEFAULTS`, `SAL_TREATMENTS`, `salCleanTreatments`, `salKind`, `salTreatmentChange`.
- Editable controls/read-only rules: `salTableFields`, `salTableRead`, `salTableChange`, `salExtraRowHtml`, `salReadExtraRows`, `salFactor`.
- Add/delete/move/restore: `salAddExtraRow`, `salRemoveExtraRow`, `salRemoveFixedRow`, `salRestoreFixedRows`, `salMoveRow`, `salLayoutRows`.
- Display-only zero handling: `salEditableAmount` renders zero in editable salary fields as an empty value with the placeholder 0, including standard/custom Monthly and Annualized fields. `salInputAmount` interprets blank salary values as numeric zero; read-only CTC-only Monthly values retain their calculated 0. `salTableChange` applies the same rule when syncing paired inputs, and `salClearDraft` blanks editable amounts without changing treatment or descriptions. Keep required transaction/card/pending amount validation unchanged.
- **Clear amounts / All rows:** `salResetClick` debounces the first click for 450 ms. One click blanks editable draft amounts (numeric zero); two quick clicks open confirmation to remove all editable rows. `salClearDraft` preserves calculated totals, and changes reach persistent storage only after Save. Restore standard rows brings back deleted standard components. Test both `su` (revision) and `sm` (monthly) editors, cancel and confirm.
- Compact sizing: desktop salary edit sheet is at most 740 CSS px, table minimum 650 px, salary inputs and controls at least 34 px; mobile scrolls the salary table horizontally and keeps 44 px control heights, with 16 px input/select font on WebKit touch devices. Avoid reducing mobile touch heights or removing the swipe hint.
- Annual summary or revisions: `salFY`, `vSalary`, `salRevForm`, `saveSalaryUpdate`, `salReapply`, `saveSalMonth`, `delSalRev`.
- Styling: `fintech-salary-edit-table`, `fintech-custom-salary-rows`, `fintech-standard-salary-row-controls`.
- Schema changes require **all** of: `SAL_BLANK`, sanitizer and migrations (`salMigrateAnnexure`, `salCleanExtras`, `salCleanRowOrder`, `salRemovedKeys`), row controls, formula helpers, `xSal`, `xSet`, `xParse`, `xApply`, JSON/Drive roundtrip and help.

Auto-posting is opt-in. `salSync` uses one Income/Salary transaction per eligible completed month from `S.salTxnFrom`, with `salYm`/`salAmt` linkage and `salTxnDone` to avoid re-adding deleted transactions. Respect manually edited amounts. Turning it off retains posted entries. Verify idempotence and no historical double-posting.

## 6. Storage and data migration

| Store / property | Purpose |
|---|---|
| localStorage `rfm_v1` | Main serialized ledger; do not rename or clear for a routine update. |
| `S.transactions`, `S.categories`, `S.nextId` | Posted rows, category/budget settings and allocation of new IDs. |
| `S.salary`, `S.salRevs`, `S.salaryLegacy` | Salary history and effective-date structures. |
| `S.pending`, `S.pendingRecent`, `S.stSeen` | Unapproved entries and duplicate-tracking data. |
| `S.cards`, `S.cardLists` | Daily Card Exp records and choices. |
| `S.settings` | Ledger profile, currency, income target, feature flags, salary posting. |
| `rfm_v1_pre_import`, `rfm_v1_damaged_*` | Verified local recovery checkpoint and raw damaged-state copies. |
| `rfm_auth`, `rfm_lock`, `rfm_welcome_seen_v2` | Device-local auth, lock config and welcome state. |
| `rfm_drive`, `rfm_sync`, `rfm_drive_session` | Drive config, sync state, browser session token storage (sessionStorage for last key). |
| `fl_ui_zoom`, `rfm_fl_theme`, `rfm_fl_sidebar`, `rfm_tx_group_date` | Device-side preferences: do not mix them with ledger data. |
| `rfm_notif_consent` | Local consent flag for native notification capture. |
| `ui` | In-memory current page, filters, sorting, selection, salary FY; not the primary persisted ledger. |

`seedState()` constructs initial data. `load()` validates saved data, keeps raw damaged copies where possible and calls `migrate()`. `sanitize()` validates objects and rows; `strictLedgerNumber`, `calendarISO`, `storedDate`, `matchedExpression` enforce data rules. `save()` handles persistence and sync marking, retaining a previously committed state when save fails.

For a new field, define a safe default, specify units/types, add sanitation/migration for missing or invalid values, update exports/imports and handle old backups. Do not regenerate IDs arbitrarily. Avoid accepting arbitrary object keys into plain dictionaries; use Map or null-prototype maps for names. Check storage failure and migration from old installations.

## 7. Excel export/import and backup protection

### Workbook map

The workbook is built by `buildXlsx` / `makeXlsx` / `exportXlsx`, with `StyleBook`, `XSheet`, `xChart`, `packXlsx`, ZIP/XML helpers and shared formatting. No separate Excel template file is required in the repository.

| Sheet | Writer | Data contract |
|---|---|---|
| Dashboard | `xDash` | Editable report year (C3) sourced from transaction dates; calculated summaries/charts. Import must not treat report selectors/formulas/totals as authoritative transaction data. |
| Transactions | `xTx` | Editable date, description, category, type, payment, notes, amount, Cashflow direction/person, expression. Derived chart or helper formula columns are not source data. |
| Cashflow | `xCf` | Formula-based person balances from Transactions; retain legacy compatibility with older standalone data. |
| Salary | `xSal` | Four bounded input sections: monthly pay, custom components, earlier-year totals and stored revisions; jump links, calculated summaries and hidden metadata. |
| Settings | `xSet` | Editable profile, category/budget and recurrence settings, independent budget year/month selectors (G12/G13). |


**Verify worksheet titles in the writer and header maps before renaming.** The importer uses normalized names and headers, not just fixed sheet order. The exported file's formulas, cached values, number formats, charts, validation dropdowns and current settings must agree. If changing an Excel column: update writer, formulas referencing that column, importer header recognition, validation/field mapping, template/sample rows and legacy header aliases. Test an actual exported XLSX opened, edited and reimported. Do not delete unknown user-added workbook sheets casually; `xCaptureExtra`, `xKeepExtra`, `xExtraBuild` preserve supported extras.

### Excel restore pipeline

1. `restoreFile` accepts JSON or XLSX and dispatches the appropriate path.
2. `xUnzip` / `xReadBook` read XLSX; `xTable` / `xRows` locate headers and rows; `xDateIso` / `xYm` normalize dates.
3. `xParse` validates recognized sheets and row inputs (required headers, valid dates, known type/treatment, numeric values, Cashflow person/direction consistency, salary metadata). Reports invalid rows, duplicates, stale expressions and errors; any validation issue in recognized inputs blocks the entire Excel import. Identical transaction rows are warned about but retained, not silently deduplicated. Do not weaken validation to make a damaged workbook import.
4. `xApply` constructs a candidate ledger, preserving data from unrepresented sections as appropriate and supporting older layouts. A present, deliberately empty data section may differ from an absent older section. Test both.
5. Before writing, show validation results, duplicates and `importBalancePreview`. Obtain confirmation and modification authorization.
6. `commitProtectedImport` makes a verified local recovery snapshot via `makeImportBackup`, applies the candidate, saves and keeps prior backup/ledger on failure.
7. On success rerender, re-evaluate relevant recurrence/salary state and mark the new data for sync as appropriate.

Never call `S = imported` / `localStorage.setItem(KEY, ...)` directly from a new import button in order to bypass this pipeline. Use `withLedgerWrite` and `commitProtectedImport` after validation. Keep recovery available via `downloadImportBackup`, `restoreImportBackup` and `importBackupGet`. If storage quota prevents a verified backup, cancel import and retain existing ledger. Recovery restore itself creates a checkpoint of the previous ledger. Clearing/logout intentionally removes local recovery; encourage external JSON backup.

JSON is the complete ledger backup including Inbox; Excel is an editable financial/report format and does not replace full JSON backup. Device PIN/theme/sign-in state is not restored from ledger JSON. `exportJSON`, `importJSON`, `sanitize`, `migrate` and protected commit must support any new persisted field.

## 8. Security, login, Drive and native behavior

- **Login/profile:** `authGet`, `authSet`, `gateGuest`, `gateGoogle`, `profileAsk`, `profileDone`, `welcomeAfterLogin`, `watchGuideSetup`, `logoutDo`. Preserve current flow (Guest/Google, Read More guide, profile, optional tabs) and logout cleanup.
- **App lock:** `lockHash`, `lockCfg`, `lockSetup`, `lockVerify`, `lockCheck`, `bioPlugin`, `bioAuthenticate`, `vLock`, `writeUnlockDelay`. PIN remains fallback; native and supported browser verification differ. A five-minute modification authorization is separate from selected app-lock inactivity timeout. Do not describe local PIN as database encryption.
- **New data mutation:** review `WRITE_ACTIONS`, `WRITE_UI_ONLY`, `withLedgerWrite`, `installWriteGuards`, `gateUserWrite`. Add appropriate handler protection, including direct callbacks, and verify cancellation cannot write data. Background tasks intentionally have different authorization semantics; do not blindly gate sync/recurrence startup.
- **Drive:** `driveToken` and `deviceSignIn` / `syncToken` obtain tokens for supported platform; `syncRemote`, `syncUpload`, `syncApply`, `syncConflict`, `syncRun` manage `Finance_Ledger_Sync.json` and revisions. `syncMarkDirty` schedules writes; preserve revision/conflict handling, verified upload receipt and offline/dirty state. Never silently overwrite a newer remote copy. `vSync`, `updateGoogleNavLight`, `syncStatus` display real connection vs sync result. Smart/Automatic/Manual reconnect have different popup behavior, preserve selection.
- **Android native notification delivery:** listener → native queue → `NotifInbox.peek` → `drainNative` validates/adds pending Inbox → acknowledge only successfully handled notifications. `pauseAndClear` on logout; consent and permission revocation must work. Lite excludes notification listener and related classes, Full includes them.
- **New permission, native plugin or data type:** update native source templates (not only generated Android), `MainActivity.java`, `apply-notif.js`, `verify-project.js`, applicable workflows and both privacy pages. Test Lite vs Full, denied permission, logout/reinstall and real device behavior.

Google public client IDs may be configured in repository variables. Android device OAuth secret is injected for private builds, but a distributed APK is inspectable; do not mistake build-time injection for keeping a shipped credential secret. Never log or commit tokens, keys, financial debug data or personal backups.

## 9. Local development and deployment

Requirements for Android: Node.js 22+, Java 21, Android SDK, Python 3 and Pillow. Web preview can run with Python alone.

From the extracted root:

```bash
# Quick web preview (do not open a personal ledger in a test profile)
python3 -m http.server 8080 --directory www
# Browse to http://localhost:8080

# Install build dependencies and regenerate assets if branding changed
npm install
python3 -m pip install Pillow
npm run assets

# Required after changes to web assets / index.html
node scripts/stamp-build.js www
npm run verify:source
```

`stamp-build.js` makes HTML `<meta name="build">` and service worker `CACHE` match. All three GitHub workflows stamp before public-source validation and again after OAuth injection, then verify packaged assets. They use the same commit-derived ID for web and Android. Local stamping uses a content hash so edits trigger cache changes even before committing. If adding a new required static asset, update `www/sw.js` FILES and the Pages packaging workflow where required. Never cache per-user data or OAuth callbacks.

```bash
# Debug Full APK locally
npm run apk
# Debug Lite APK, macOS/Linux
NOTIF_CAPTURE=0 npm run apk
# Local release bundle (production distribution requires the signed workflow)
npm run aab
```

Use `FINANCE_DEBUG_KEYSTORE_PATH` only for a local private matching signing key if needed. Build scripts protect against replacing an incompatible existing key. GitHub Actions:

| Workflow | When to use |
|---|---|
| Publish web version (GitHub Pages) | Website/PWA updates; Pages source is GitHub Actions. |
| Build Android APK (for your own phone) | Test installation of both Lite and Full; match existing debug signing identity via `PRIVATE_DEBUG_KEYSTORE_BASE64`. |
| Release to Google Play | Signed AAB with production `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD` and optional `PLAY_SERVICE_ACCOUNT_JSON`. Follow Play Store guide and keep production/test signing separate. |

Optional Google configuration: `GOOGLE_WEB_CLIENT_ID` and `GOOGLE_DEVICE_CLIENT_ID` variables, `GOOGLE_DEVICE_CLIENT_SECRET` secret for Android device sign-in. Use appropriate authorized HTTPS origin for web.

Never uninstall as an ordinary update step. Keep package ID and signer consistent to preserve in-place update compatibility, increment versions as required. Export external JSON before installing/removing or clearing any version. Keep previous known-good source/build and the existing private signer.

## 10. Regression checklist — choose tests by change

Run `npm run verify:source` for every source change. It checks integrity, syntax, manifest/icons, cache parity, privacy parity, native files and source credential hygiene; **it is not a full functional test**. The prior release was tested separately with a simulated DOM regression harness (201/201), service worker tests (6/6) and native build-script fixtures. That harness and its sample files are **not included in the 34-file ZIP**. Do not claim those checks reran simply because `verify:source` passed. Future developers can implement and retain a separate regression suite in source control if desired, using synthetic data only.

| Area changed | Minimum acceptance tests |
|---|---|
| UI, sidebar, theme, typography | Desktop expanded/compact/hover/logo pin; mobile bottom tabs, floating +, Back, narrow and wide screens; Light/Dark/System; zoom; keyboard focus and reduced motion. |
| Dashboard, graphs and filters | Year/month, all-years, month/year tables, category lists, tile drilling, cumulative through-date, Given/Received; old filters cleared; compare results with actual transaction rows. |
| New transaction / calculator | Add/edit/delete, decimals/expression, invalid input/divide-by-zero, date validity, required person or category, payment lists, grouping, bulk copy; check actual balance. |
| Cashflow | Given 10,000 received 5,000 → net +5,000; ₹0.25/−₹0.25 direction; offsetting persons → aggregate zero but individual obligations; special person/category names; Excel consistency. |
| Salary | Reference annexure calculations above; edit/delete/reorder standard/custom rows; CTC-only readonly monthly; change treatment; add custom Deduct; single/double reset and cancel; verify draft-only change and restore; legacy, revisions, automatic posting, future month and duplicates. |
| Excel | Export template + data; reopen workbook in actual Excel; edit amount/date/description/treatment/annualized; add/delete rows; edit shared category type and budget; import; compare app and formula totals; invalid numeric cells, renamed/missing headers, duplicate rows, legacy and absent/empty sheets, unknown extra sheets. |
| JSON / import recovery | External backup, successful import, cancelled/invalid import, restore checkpoint, storage quota/failure. Verify ledger and prior recovery unchanged when import fails. |
| Inbox / Daily Cards / repeats | Parse realistic anonymized inputs, review/approve/reject/group, convert card once, repeated dates on month-end, avoid duplicate posting on reload. |
| Security / Google sync | PIN wrong/right, biometric fallback, write authorization expiry/cancel, sign-out/clear, Guest vs Google, both-device conflicts, offline changes, manual/automatic/smart reconnect, receipt, network failure. Use an authorized test account. |
| PWA | HTTPS install, offline launch, update after cache stamp, API/auth bypass, unrelated caches survive; old install data preserved. |
| Android | Build Lite/Full, install/update using matching sign key, actual biometric/notification permission, native Back and file export/import, offline/online, logout/queue clear. Verify permissions and manifest. |

## 11. How to make any future change safely

1. Back up the current source and use a separate branch/private test profile. Confirm JSON backup and baseline build.
2. Identify feature and expected behavior using Sections 3–8. Search stable symbols, then existing HTML/CSS and related event handlers.
3. Make the smallest edit in the authoritative source. Do not edit generated `android/` as the only change; do not create another obsolete style or global-function wrapper.
4. For financial/data changes: check storage → validation → calculation → UI → Excel/JSON → Drive → migrations. Preserve old headers and stable internal keys unless deliberately versioning the schema.
5. For UI-only changes: preserve handlers, formulas and both responsive layouts. Never alter data just to change colors, labels or grouping.
6. Update in-app How to use (`vGuide`) and README when the workflow changes. Update Play guide/privacy if release, permission or data policy changes.
7. Regenerate assets if applicable; stamp build and run verification + relevant functional tests. Get real browser/Excel/Android checks where needed.
8. Review diff: no credentials, personal data, unrelated redesign, duplicate logic, unused variables, stale CSS or generated files.
9. Report changed/unchanged files, test results, compatibility or migration notes, and known limitations. Upload project contents to GitHub root — including hidden workflows; only replace changed files when prior version is already deployed.

### Common change examples

**Change tile color:** edit final theme variables/CSS in `www/index.html`, test all themes and contrast, stamp `www/sw.js`. No need to touch `agg`, Excel parser, native Java or signing.

**Add a transaction field:** add form/validation and state in HTML, update `sanitize`/migration, Excel writer and parser, JSON compatibility, sync and documentation. Test old files with missing field and new roundtrip.

**Change salary component labels without changing calculation:** update display labels via stable keys; do not rename legacy Excel headers just to match visible labels. Test existing and new revisions, custom rows and Excel roundtrip.

**Add a new CTC calculation:** explicitly define treatment/units; update shared salary functions, subtotal rendering, Excel formulas/cached values and tests together. Document effect on past vs future records; never silently change historical salaries.

**Change logo:** update `assets/images/logo.png`, generate assets, check the in-app APP_ICON reference, generated icons and Excel branding, stamp, rebuild APK/PWA. Preserve application ID and signing key.

**Change app lock or Google Drive behavior:** review security/consent, import checkpoint and conflict paths, device distinctions and privacy policy; test failure and cancellation on a safe account. This is not a visual-only change.

---

**Maintenance note:** This guide documents the actual audited baseline. Search anchors remain more reliable than line numbers as the app evolves. The guide does not modify the application or assert that live Microsoft Excel, Google Drive or physical Android device testing was completed for this documentation task.

## 12. Previous synchronization audit — 27 December 2026

The previous synchronization release kept the 34-file runtime/source package. This maintenance guide is delivered separately; it is not required to build or deploy the app.

| Check | Result |
|---|---|
| Functional regression suite (VM with isolated test data) | 208 passed / 0 failed |
| Service worker lifecycle, offline fallback, bypass and quota checks | 6 passed / 0 failed |
| Build stamp repair, local uncommitted changes, cross-target CI build ID, source credential checks | 4 passed / 0 failed |
| GitHub Actions workflow ordering and YAML syntax | All 3 passed |
| Excel real .xlsx fixture edits, invalid input/header protection, recovery backup and historical compatibility | Passed within regression suite |
| Additional branded Excel export and reopen | Passed |
| Static project verification and AST identifier reference scan | Passed; no additional clearly unused declarations identified |
| Real browser rendering, actual Android APK install/upgrade, native biometric/notification use and live Google Drive authentication | Not verified in this execution; local browser executable unavailable, no device or live test account. |

**Previous sync-audit source changes relative to the compact-salary-reset ZIP:** README, `scripts/stamp-build.js`, and the three GitHub workflows. Application HTML, salary formulas, Excel code, service worker runtime, native resources, branding and app identity remain byte-identical. Build/cache IDs already match. Workflows now automatically repair a stale stamp before the public-source check and retain the post-injection validation.

## 13. Previous zero-amount entry update — 27 December 2026

Source changes: `www/index.html`, `www/sw.js` (matching build/cache stamp), and `README.md`. No changes to salary or transaction accounting formulas, persisted data schema, Excel import/export, native code, workflow or signing identity. The package still contains all 34 required source files.

Acceptance tests: focus/click on plain numeric zero selects it; nonzero, expressions, read-only and disabled inputs are not selected; zero salary fields render blank with placeholder; monthly/annualized values reconcile; CTC-only calculated Monthly continues displaying numeric zero; reset empties editable amount fields and totals remain zero. Existing records and recovery backups are unaffected by focus. Actual desktop/mobile focus and touch interaction still needs a real device/browser test.

## 14. Previous Cashflow entry update — 27 December 2026

Updated `www/index.html`, `www/sw.js` (matching build/cache stamp) and README. The 34-file source inventory is unchanged. Verify the header and floating Add actions, Person + Add new list, case-insensitive duplicate validation, prior selection on Done without adding, chosen person on Add + Done, expression preservation and preview, editing an existing entry without duplication, local storage failure rollback, and real browser/device interaction. Financial calculations, Excel import/export, security handlers, and signing workflows are unchanged. JSON is still the appropriate full backup for standalone dropdown choices; Excel continues to store Cashflow entries and their associated persons.

## 15. Session-only draft recovery — 27 December 2026

Updated `www/index.html`, the paired `www/sw.js` cache stamp and `README.md`. The package retains the same 34 required source files. Covered forms include new/edit transactions and Cashflow, category and person/payment lists, salary revision/month and custom row controls, card entries and lists, pasted bank messages, copy/move, profile/tab setup, Drive configuration and Inbox approval/grouping. Non-editable status sheets and security/destructive-confirmation windows are excluded.

Verification: 215 existing functional regression checks and eight focused draft-controller checks passed using isolated test data and a simulated DOM; no storage or ledger changes occur just from parking/reopening. Successful data replacement clears draft context; failed protected import preserves it. Native/browser Back history and physical touch interactions still require live testing. Restart/reload clears the in-memory drafts by design.

## 16. Wider desktop salary editor — 27 December 2026

The base salary editor remains capped at 740 CSS pixels. For desktop screens at least 800 CSS pixels wide with hover and a fine pointer, `fintech-salary-edit-table` now overrides the salary sheet maximum width to `min(1120px, calc(100% - 32px))`. It applies only to sheets containing the salary edit table: salary revisions, Add a month and editing an existing month. The width is viewport-aware; the compact treatment selector, fonts, row actions and mobile scroll/touch behaviour are unchanged. Other dialogs retain their original width. No arithmetic, salary data, Excel, draft recovery or Android code has changed.

Changed files: `www/index.html`, `www/sw.js` (generated cache stamp), `README.md`. All 34 project files remain in the ZIP. Static project validation and ZIP integrity passed. The regression suite returned 214 passes and one expected exact-CSS comparison mismatch for the intentional desktop width rule; a revised scoped comparison passed, verifying that all remaining salary CSS and 44px mobile touch targets are unchanged. Eight draft-recovery and six service-worker checks passed. Live desktop and mobile rendering could not be verified because the local Chromium executable is unavailable. Visually check all three salary forms on desktop and mobile after deployment.

## 17. Previous charts and Excel synchronization — 28 December 2026 (historical)

### Changed source files

- `www/index.html`: shared dashboard graph viewBox and max width; Excel Cashflow sign convention/sums, synchronized monthly and annual chart series, grouped salary details, input protection and formula visibility, related import/header logic, and in-app usage guide.
- `www/sw.js`: regenerated cache stamp matching the HTML. The existing GitHub workflows automatically keep the build stamps in sync.
- `README.md`: updated guide for the six-sheet workbook.

No added/removed runtime files (34 total). The app's stored ledger format, financial formulas `agg`, salary arithmetic, PIN/biometric protection, session drafts, JSON/Drive synchronization, native Android source, signing and package ID remain unchanged.

### Desktop graphs

Both web financial trend charts share the same SVG geometry, three bars (income, expense, investment) and balance line. The desktop maximum chart width is 960 px; the viewBox is 960 × 210 at wide viewports and 760 × 210 on smaller desktop viewports, with mobile width categories preserved. The SVG remains proportionally scaled, centered, and responsive; tooltip coordinates follow the same viewBox. The Excel monthly trend chart now has the same three-bar/one-line series as the annual chart.

### Excel layout and compatibility

The previous release had six built-in tabs: Dashboard, Transactions, Cashflow, Salary, Settings and Salary Details. Superseded by section 18. The separate FL Custom Salary Rows tab is no longer generated. Salary monthly pay and FY/revision summary stay in Salary; Salary Details holds three tables: custom components (B:G), earlier-year totals (I:N) and stored revisions (P onwards, including future revisions). Settings retains profile, budget and categories with Repeat monthly and Repeat day adjacent. Custom component amounts are editable through Annualized; Monthly is calculated. Keep headers, treatments, row-order and removed-row metadata intact. Deleting custom input rows in a complete details table clears those components on import.

For old files, `xParse` recognizes earlier-year/revision inputs on Settings and the legacy FL Custom Salary Rows sheet. New files prefer the consolidated sheet; missing required headers block import. `X_OWN` recognizes both current and legacy names, preventing old app-owned sheets from being accidentally republished as user-added tabs. Other user-added worksheets are preserved; external formulas in them that refer to the moved old salary columns or retired tab may need to be updated manually.

### Cashflow sign contract

Excel Amount is negative for Given and positive for Received (including two decimal places). The app keeps its established internal convention; direction and Person are authoritative on import, which normalizes the sign and keeps matched calculator expressions. `xCashflowSum` calculates absolute magnitudes separately by direction and type, so both old/new sign conventions and edits remain consistent. Dashboard, Transactions, person balances and monthly/yearly calculations use Given − Received as lending net, and Income − Expense − Investment − lending net as balance. Person helpers cover all 20,000 prepared transaction rows. Source arithmetic in the web app is unchanged.

### Formula visibility and editing

Generated app sheets have password-free worksheet protection. Formula styles have the hidden flag and derived cells are locked; input cells/selectors/prepared blank rows are unlocked, including salary carry-forward inputs that can be overwritten. Excel calculation is automatic; report formulas remain live. Use Review → Unprotect Sheet (no password) for structural changes. This prevents ordinary formula viewing/editing but is not a security mechanism; unprotecting or inspecting XML exposes formulas. User-added worksheets are not altered to hide their formulas. Dashboard, Cashflow and calculated salary totals are derived reports; import uses inputs rather than formula caches. After importing, re-export to rebuild all summary periods/categories and chart ranges. Excel and web are synchronized through explicit import/export, not a continuous live link.

### Verification (isolated sample data)

- 215 regression tests passed; updated three exact-code snapshots to allow the intentional Excel parser change while requiring unrelated financial, security, and handler code to remain unchanged.
- 11 targeted chart/workbook/protection/sign/salary/edited-file round-trip checks passed.
- 8 session draft checks and 6 service-worker checks passed.
- Actual previous-release XLSX imported successfully with the legacy signs, Settings salary data and old custom-row sheet.
- A real edited XLSX was forced to recalculate in LibreOffice after clearing its formula caches, then read and reimported. All 30 compared figures matched the web app/re-export and no Excel formula error cells were found. In the synthetic test, Given ₹12,000.25, Received ₹6,500.50, lending net ₹5,499.75, balance ₹36,000.25; edited salary monthly gross ₹55,423, in-hand ₹52,123 and annual CTC ₹784,159. The updated salary revision, custom amounts and historical gross survived import and recovery backup creation.
- Source syntax, build cache/manifest, public-source verification and ZIP integrity passed.

Live browser/device chart appearance and actual Microsoft Excel UI/formula-bar behavior have not been verified here; the local Chromium executable is unavailable. LibreOffice conversion and recalculation were verified, not live Microsoft Excel or Google Drive. Export a private JSON backup before updating or importing production ledger data.


## 18. Previous consolidated Excel and future-year selection — 28 December 2026 (year selection superseded by section 19)

### Files to deploy

| File | Change |
|---|---|
| `www/index.html` | Single Salary export, bounded parser sections, hide optional/technical fields, Cashflow-dependent validation and year selector synchronization; updated built-in guide. |
| `www/sw.js` | Generated cache/build stamp. Regenerate with `node scripts/stamp-build.js www` after changing HTML. |
| `README.md` | Current workbook instructions and compatibility limitations. |

The other 31 source files are unchanged. Use the complete ZIP for GitHub or replace only the three listed files in the matching previous release. No Android permission, signing key, manifest or native code changes.

### New workbook contract

Exactly five generated app tabs: **Dashboard, Transactions, Cashflow, Salary, Settings**. User-added tabs may also be retained. 
- `xSal` writes B:W monthly data and calculated totals, then hidden descriptions, treatments, row-order and removed-row metadata. Legacy medical allowance, advance statutory and Internet fields are hidden when unused; existing nonzero/customized records keep them visible. The fixed-pay helper and calculated custom-amount helpers are hidden. Do not delete metadata columns.
- Below monthly pay, `xSal` writes custom components (B:G), earlier-year totals (B:G), and stored revisions (B:W with hidden metadata). Jump links in row 3 navigate these sections. Titles are identified by `SAL_SECTIONS`, with `SAL_SINGLE_TAG` marking the new layout. Section boundaries, not blank gaps or fixed row positions, delimit each import; prepared rows support ordinary additions. Edit custom Annualized and parent month/revision, not its calculated Monthly. Keep section titles and headers intact.
- `xParse` reads each section via bounded `xTable` and `xRows`. It continues accepting previous Salary Details, FL Custom Salary Rows and salary fields in legacy Settings. `X_OWN` excludes retired app sheet names from passthrough. If a personal worksheet references the retired sheet/old cell coordinates, update those references manually.
- Transactions I (Given/Received) uses a dependent list pointing to hidden M2:M4 based on Type E. J (Person) uses custom validation. Non-Cashflow I/J are grey; stale values red. A change of Type does not erase prior values: clear I/J when changing away from Cashflow. Ordinary invalid edits are blocked, but standard .xlsx cannot dynamically set worksheet cell locks or stop every paste; `xParse` rejects incompatible values before any commit. No macro or VBA required. Direction controls the sign, and Cashflow helpers ignore other transaction types.
- `xYearList` includes recorded and selected years plus the next 20 years. `xSet` puts the list in hidden column L, with shared year input G12 and month G13. Type a valid whole year outside the list if needed (Excel warns); the import checks 1900–9998 and a valid month. Dashboard C3 follows the Settings year; the year-wise table includes a dynamic extra row when a selected year has no existing transaction history. The app's Dashboard and Budget & Categories offer the same future-year choices; a successfully validated and backed-up import applies the selected period. Older workbooks continue to import without changing the view.
- Formula cells remain hidden/locked, and input cells editable. Re-export after import to reflect all current data/schema. Use a separate JSON backup for full-ledger recovery.

### Verification

- Regression suite: 215 checks; session drafts: 8; service worker: 6.
- Targeted 18 checks cover five-sheet export, salary custom/revision/history round-trip, sign normalization, dependent validation and greying, protected cells, future years, legacy compatibility, charts and a real edited .xlsx import with recovery backup.
- A real synthetic workbook was edited: G12=2030, Cashflow Given ₹12,000.25, Received ₹6,500.50, salary Basic ₹20,000, custom annual amount ₹24,000, revision Basic ₹27,000, earlier-year gross ₹250,000. Forced LibreOffice recalculation produced zero formula errors; Dashboard year 2030, selected-year net ₹0, overall balance ₹36,000.25, Cashflow net ₹5,499.75, monthly gross ₹55,423, in-hand ₹52,123 and annual CTC ₹784,159. Reimport preserved the selected period and all edited salary fields.
- Actual Microsoft Excel desktop UI, physical device testing, live cloud sign-in and Google Drive synchronization were not tested in this environment; use disposable sample data first.


## 19. Entry-based year selectors — 28 December 2026

The speculative 20-year list and shared Excel selector are removed. Use Dashboard C3 for the selected dashboard reporting year; Settings G12/G13 independently control the budget year/month. Both cells are editable under ordinary worksheet protection. The year lists dynamically derive distinct calendar years from transaction dates (not salary, revisions or other tables). If no transactions exist, the current year is the only option. On the web, prefer the current year when recorded, otherwise the latest recorded year. If the displayed year's last transaction is deleted or replaced, choose an available year automatically. Excel reporting preferences are not ledger fields and do not change the app's selected period during import.

Implementation:
- `years`, `defaultEntryYear`, `ensureEntryYear`, `setY`: use real ledger dates, reject unrecorded year selection, normalize the Dashboard and transaction filters after data changes. Budget and Dashboard continue to share the same app period.
- `xYearList` provides the cached entry years at export. `xYearValidation` writes hidden, locked, formula-based year lists in Dashboard K and Settings L (at least 64 distinct-year slots, or the existing count plus 32). It uses successive MINIFS over the prepared Transactions date rows, and an OFFSET validation range whose length is the count of resulting years. Modern Excel (2019/Microsoft 365) and compatible spreadsheets recalculate these lists on actual date edits. Re-export if the workbook needs more distinct-year slots or if annual summary tables need rebuilding for multiple new historical years.
- The Dashboard annual summary may show the currently selected newly recorded year in its reserved extra row. If edits in Excel remove the last transaction for the current selection, select another available year; macro-free workbooks do not automatically overwrite editable selectors.
- New workbooks no longer apply or validate obsolete report-only Settings G12/G13 on import. Prior five-sheet, six-sheet and legacy workbook formats continue to import. No salary, transaction meaning, formula visibility, Cashflow validation, backup, Android or signing changes.

Verification: real synthetic workbook changed the 2026 income date to 2030 and selected 2030 directly in Dashboard C3. Both hidden lists recalculated to [2026, 2030] without generating 2027–2029. Dashboard showed 2030 income and net of ₹50,000; Settings remained 2026 with ₹3,500 budgeted spending. Recalculated in LibreOffice with zero formula errors, and the workbook reimported successfully while the web preserved its valid 2026 selection (2030 became selectable). 19 targeted checks cover workbook layout, salary and Cashflow compatibility, year lists, protection, edits, backup and recalculated workbook reimport. The 215-test regression suite retains the unrelated-code comparison with only the deliberately changed transaction-year default normalized; 8 draft and 6 service-worker checks also passed. Live Microsoft Excel or Android UI testing remains unverified.

Only `www/index.html`, `www/sw.js` and `README.md` changed. Upload these three files to a matching previous GitHub release or upload the complete 34-file ZIP. 


## 20. Full functional audit — 28 December 2026

Financial matching in Excel is now literal and case-sensitive: use `xExact`, `xExpenseByCategory` and `xPersonSum` in report formulas, and exact names in Cashflow helper ordering. This corrects wildcard/relational pattern interactions with names such as Food* and A*. It does not change the actual ledger arithmetic.

`inr` uses two decimal places; `xSignedFormat`, `xAmtStyle` and full-range transaction conditional formatting make the currency amount's financial sign and color follow Type and numeric sign. Cashflow remains direction-based, with original numeric sign normalized at import.

`xDate` fixes the fictitious 1900 leap-day offset. `xReadBook` retains the workbook's 1904 date-system flag, `xDateIso` and `xYm` convert recognized date fields, and `stParse` / `stFile` pass that flag for bank statements. `stDate` rejects impossible calendar dates. A 1904 backup with additional worksheets is blocked before ledger replacement to avoid reinterpreting user-sheet dates. Save a 1900-date-system copy with dates preserved. All other Excel input validation, backup protection, five-sheet format and entry-based years remain intact.

Only www/index.html, www/sw.js and README.md changed. The full functional audit report contains 255 test results, reproduced issues, recalculation evidence and real-device acceptance limitations. Do not interpret simulated UI tests or LibreOffice conversion as actual Microsoft Excel, live Google sign-in, production GitHub deployment or Android testing.

## 21. Type-dependent Excel categories, logo refresh and merged account profile — 29 December 2026

### User-facing changes

- On Transactions, select Type first. Income uses Income and Both categories, Expense and Investment use Expense and Both (identical to the web app), and Cashflow has only the fixed Cashflow option (blank is also accepted). Before selecting a Type, there is no actual category choice. Cashflow / no-Type category cells are grey when not applicable. Existing incompatible entries are highlighted red: review the category if you change Type or edit the category table.
- Category choices are linked to the editable Settings → Budget & categories table. Choose an existing prepared blank row to add a category. The generated workbook contains 500 spare category rows and 20,000 transaction rows; new types/categories recalculate in Excel without a macro. Existing categories are initially sorted by name, matching the app; new items follow the current Settings row order until the next export. Formula helpers remain hidden and protected by default.
- The five-sheet Excel layout remains unchanged. Cashflow direction, signed amounts, Person validation, salary, entry-based years, protected import preview and local backup remain unchanged. Macro-free protection cannot physically lock a cell dynamically or prevent every paste; import validation remains essential. Use Microsoft Excel for the dependent dropdowns. LibreOffice recalculates the lists, but can strip dynamic data validation rules when re-saving XLSX, including the older Cashflow and year dropdowns. Export a new workbook from the app if needed.
- The merged Settings card contains the existing profile banner/name/avatar/Log out, storage status, Drive sync/reconnect controls, Name, Currency symbol, Monthly income target and Save profile. It uses the same panels, fields, handlers and responsive desktop/mobile settings layout; all other panels remain separate.
- Original blue/gold rupee logo bytes and all PWA icon files are unchanged from the approved previous ZIP. The profile letter avatar is intentionally separate, and still follows the user's name. Icon URLs now contain a version derived from the master SHA-256, allowing browser/PWA caches to discover the correct icon without changing the application ID or start URL. Regenerated Android icons and the Excel embedded image use the same original master. Installed browser/launcher images are controlled by the OS and may update on its own schedule. Never clear app storage or uninstall without a private JSON backup and the original signing configuration.

### Implementation map

| File / symbol | Purpose |
| --- | --- |
| `www/index.html`: `xCatList`, `xCatLast`, `xCategoryKind` | Same category ordering as the app, identical type eligibility and shared prepared-row capacity. |
| `xSet` | Settings hidden M/N compute eligible positions for Income and Expense; Both is included in each. |
| `xTx` | Transactions M4/M5 hold blank and Cashflow; hidden N/O hold compact lists via INDEX/SMALL, N1/O1 hold current list counts. D7:D20000 uses an INDIRECT list with a stop validation and row-relative Type; EXACT-based conditional formatting avoids wildcard category-name errors. Hidden P1 marker and P/Q store original type/category pairs outside the transaction sort/filter region. |
| `xParse` | Marked exports validate against imported Settings categories, or current app categories if Settings is omitted. Original type/category pairs are grandfathered for historical backups: an unchanged historical pair is allowed even if the category was renamed, removed or retyped. Consequently a pasted row using the same original pair is also allowed; these hidden fields are compatibility metadata, not security controls. Legacy unmarked imports retain prior behavior. Invalid new pairs produce row errors before the protected import preview/backup/commit. |
| `vAccount(profile)`, `vSettings`, `.acct-profile` | Profile form is nested in the existing account card with a subtle separator. Keep the existing field IDs and handlers. |
| `www/index.html`, `www/manifest.json`, `www/sw.js` | Original PNG files referenced through an exact content-versioned URL. SW precaches both legacy and current icon URLs; unrelated query strings, OAuth and private API calls bypass it. |
| `scripts/generate-assets.py` | Single logo master `assets/images/logo.png`; regenerate the web/Android PNGs and replace the brand-version token in all three web files. |
| `scripts/verify-project.js` | Validate local icon paths, dimensions, content-version token from master, offline manifest references and HTML logo URLs. |
| `README.md` | Usage, compatibility, deployment and logo refresh instructions. |

### Verification and handoff

- Regenerated PWA images had identical SHA-256 checksums to the approved ZIP; the original master hash begins `189ac04e18ac`. Generated all five Android density sets in a temporary build copy. Confirmed an actual generated XLSX contained the original 512px PNG. Source checks pass and the HTML/SW build stamp is synchronized.
- Existing regression checks: 215; targeted synchronization checks: 19; draft checks: 8; additional import/DOM checks: 7; service-worker checks: 8 (two new icon-query checks).
- Sixteen new targeted checks cover all category mappings, strict validation scope, conditional formatting, hidden metadata, historical category retention, pasted incompatible input, Type edits, Both, Cashflow, original embedded logo, merged Settings card, profile save and recalculated workbook reimport.
- Edited a synthetic XLSX: retyped Expense category `E only` as Both, added `New income` and `New expense` to prepared Settings rows. Forced LibreOffice recalculation: Income choices expanded to five, Expense/Investment expanded to four, Cashflow resolved to its only fixed value and no-Type resolved to blank. Reimport accepted the edited categories and preserved all five transactions including a historical removed category. Actual Microsoft Excel dropdown clicks, live browser rendering, Google Drive sign-in and physical Android launcher refresh were not tested here.
- Modified source files only: `www/index.html`, `www/manifest.json`, `www/sw.js`, `scripts/generate-assets.py`, `scripts/verify-project.js`, `README.md`. All other files, including original logo PNGs and workflows, are unchanged. Upload the complete 34-file source ZIP or replace these six files in the immediately preceding release. GitHub Actions regenerate branding and synchronize the service worker automatically. Do not upload QA workbooks, private backups, generated APKs or signing keys.

## 22. Standard account layout and offline Excel app icon — 29 December 2026

### Settings layout

- Keep one account card for both desktop and mobile, with a compact navy identity banner, name/profile-letter avatar, guest/Google chip and Log out on the right.
- Put the editable Profile section directly below the banner. The Name field spans the form width; Currency symbol and Monthly income target sit in two columns and stack on narrow phones. Every field has an associated label, subtle input border and shared theme-aware colors. The Save profile action aligns to the right.
- The Google Drive Sync section follows, separated by one subtle border. It contains a compact connection status pill, device/Drive storage information, backup filename, live upload status, Sign in with Google or Sync now/Turn off and the labeled reconnect selector. Actions and form controls remain functional. The narrow-phone breakpoint keeps controls usable.
- Preserve the existing personalized profile-letter avatar, the account state and all storage, sync, logout and profile logic. In `vAccount(profile)`, the profile markup is rendered before `vSync(storage)`; `vSettings` contains the same field IDs, values, auto-save and save handlers. `vSync` contains the same status IDs, sync and reconnect handlers, and status text.
- Account-specific styles are in `<style id="account-layout-preview">`. They use the existing theme variables and responsive layout without changing the app's other screens.

### Excel logo

The former runtime `fetch(APP_ICON)` could fail on an offline/file-hosted application and replace the logo with a currency symbol. It is removed. `XLSX_APP_ICON_B64` is the exact original 192 × 192 app/PWA PNG, not a newly drawn icon or a profile avatar. This resolution is sufficient for the existing 64px workbook header picture. `xLogo` lazily decodes the embedded bytes; `xHead` marks each of the five standard worksheets for the shared logo drawing. `packXlsx` embeds one PNG in `xl/media/appLogo.png`, referenced by all five sheet drawings with locked aspect ratio. Both export and template work offline without a separate image fetch.

`scripts/generate-assets.py` regenerates the base64 from `www/icon-192.png` whenever the existing master `assets/images/logo.png` is regenerated. `scripts/verify-project.js` checks that the embedded image is byte-for-byte equal to the real PWA icon. The logo master, PWA/Android PNGs, manifest identity and GitHub workflows are unchanged.

### Verification

- Full suite: 215 regression checks; 19 sync/Excel checks; 20 category/profile/logo checks; 8 draft checks; 7 additional import/DOM checks; 8 service-worker checks (277 total). The historical source-comparison regression was normalized solely for the deliberate removal of the old runtime image fetch; calculations and save routines still compare exactly.
- Synthetic exports and templates with image fetching deliberately disabled include the exact app icon. Confirmed all five worksheets reference the same embedded PNG and square aspect-locked drawing. LibreOffice successfully reopened and saved the generated XLSX with all five picture references; the resulting image was pixel-identical to the original. Native Excel desktop interaction, live web-browser visual rendering, real Google sign-in and Android device testing were not available.
- Verified guest and Google mock-account states; all field IDs, associated labels, Save profile, Log out, sign-in, Sync now, Turn off, status and reconnect controls are retained. Existing category dropdown and import/backup behavior are unchanged, including the prior LibreOffice dropdown-resave caveat.
- Exact source files changed: `www/index.html`, `www/sw.js`, `scripts/generate-assets.py`, `scripts/verify-project.js`, `README.md`. All 34 repository source files remain in the ZIP. CI regenerates the icon and stamps the service worker automatically.

## 23. Screenshot-approved Settings design restored — 29 December 2026

The user selected the earlier two-card Settings design shown in their latest reference screenshot. This supersedes the merged account layout described in sections 21–22; the Excel and other functional improvements from those sections remain active.

- Account/Google Drive Sync card: original navy banner, personalized avatar, profile name, login mode and right-aligned Log out; local storage information or Google account backup reminder; Google Drive Sync heading/status, explanatory note, upload status, full-width sign-in or sync actions and reconnect dropdown.
- Separate User profile card below it: original User profile heading/icon, Name, Currency symbol and Monthly income target in their original bordered field/toolbar arrangement, and Save profile at the left.
- The original `vAccount`, `vSync`, first portion of `vSettings`, and `account-card-v1` / `account-layout-preview` CSS are restored from the last pre-merge/full-audit version. Invisible label associations remain for accessibility. The same app light/dark palette, desktop/mobile responsiveness, field IDs, profile auto-save/save, account/logout and reconnect/sync handlers are retained. This is a presentation-only change; no application data, calculation, import/export or synchronization logic was rolled back.
- The original app icon remains embedded offline in all five Excel sheets, including templates. The dependent Type/Category dropdown and import validation/history compatibility, salary data, backup safeguards and entry-year selectors remain untouched.
- Only three source files changed from the immediately preceding standard-settings release: `www/index.html` (presentation and in-app usage text), `www/sw.js` (matching cache stamp), `README.md` (current settings instructions). All 34 source files remain present. The logo asset master, all PNGs, icon generator, workflows and project verification logic are retained.

Testing: screenshot-matching account CSS was compared exactly to the earlier approved code; the rendered-template markup was checked for two separate cards, correct order, all original labels and actions, and guest/Google account states. The original Excel icon is verified in all five generated sheet drawings and the offline template; the import and category checks remain enabled. The source/build verifier passes. This is source/markup verification, not an actual live device visual comparison.

Full regression result: 277/277 checks passed (215 general, 20 category/profile/logo, 19 sync/Excel, 8 draft, 7 additional import/DOM and 8 service-worker checks).

## 24. Excel Cashflow person-level #VALUE! fix — 29 December 2026

### Issue and repair

A Microsoft Excel screenshot showed correct Cashflow KPI totals (Given 10,000, Received 5,000, Net 5,000, one person) but #VALUE! in the person-level Given/Received/Net balance/Status cells. The earlier person formula used SUMPRODUCT with a nested IFERROR(ABS(whole Amount column),0), which is a likely array-evaluation compatibility cause. The KPI formula did not use that nesting.

In `www/index.html`, `xPersonSum(direction,person)` now uses two plain SUMPRODUCT calls with equal-sized arguments from Transactions rows 7–20000:

- exact literal person-name match using EXACT (case matching and literal *, ?, ~, comparison operators remain intact);
- Cashflow transaction type and the selected Given/Received direction;
- the signed numeric Amount range, summed separately for amounts greater than/equal to zero and less than zero, then positive sum minus negative sum.

This adds individual absolute amounts without a nested ABS/IFERROR array. For ordinary numeric inputs either sign is accepted; Given/Received is authoritative. The per-person result remains positive Given and Received amounts, Net = Given minus Received, and the existing owes you / you owe / settled threshold. Do not use a blanket IFERROR returning zero for a genuinely invalid cell, because it could hide a data/calculation problem.

No changes to the Cashflow KPI totals, transaction amount convention, app ledger formulas, import validation, history, Excel app logo, category dropdowns, salary, Settings design or signing. The Cashflow subtitle is shorter and uses singular "person" when appropriate, avoiding the clipped "1 people" shown in the report. No new sheets or columns.

Existing workbooks are not rewritten automatically. After updating the app, export a fresh workbook. If a user has edited valid Transactions in an older workbook, back up the current ledger, import the edited workbook using the existing validation/preview/backup flow, and re-export. The derived Cashflow person totals are ignored for modern workbook imports; the Transactions records are the source of truth.

### Verification

- Original screenshot scenario: forced recalculation of a newly generated, uncached Excel workbook in LibreOffice resulted in Rahul: Given 10,000; Received 5,000; Net 5,000; Status "owes you"; KPI totals reconcile and the next unpopulated row is blank.
- Real synthetic XLSX edits: reversed signs on existing Cashflow transactions, then added two Rahul entries (Given +500.25, Received -100.50) and a new person's Received -20.25. After forced recalculation, Rahul's balances were 10,512.59 given, 5,101.73 received and 5,410.86 net; whole workbook totals 10,574.03 given, 5,139.16 received and 5,434.87 net; 11 people; no formula errors anywhere. The new person showed -20.25 and "you owe", and equal given/received showed "settled". Literal names A*, Ax, A?, A~, >200, Case, case, 123 and constructor remained separate; blanks stayed blank.
- The recalculated edited workbook reimported without skipped rows; original and newly edited Cashflow entries were preserved, with direction-normalized internal amounts. A modern workbook containing errors in the derived Cashflow sheet still parses valid Transactions input.
- 277 existing checks plus 8 new targeted checks passed (285 total); two real workbook recalculations additionally verified live formulas, not just cached outputs. Source/build verification passed. The original Excel error was reported in Microsoft Excel, which is not available here: the cause is inferred from the formula structure and the fix is verified in LibreOffice, not in native Microsoft Excel. Please confirm with a fresh export in Excel after upgrading.
- Only changed repository files: `www/index.html` (formula and subtitle), `www/sw.js` (updated cache stamp), and `README.md` (explanation and re-export guidance). All 34 required source files retained.

## 25. Transaction required-field validation and Cashflow auto-category — 29 December 2026

### Required input contract

| Input | Income / Expense / Investment | Cashflow |
|---|---|---|
| Type, date, amount | Required | Required |
| Description | Required | Generated from direction and person |
| Category | Required, based on type and live Settings categories | Auto-selected Cashflow |
| Given / Received, Person | Not applicable | Required |
| Payment, Notes | Optional | Optional |

The web Add/Edit transaction form retains its calculator, signed and explicit zero amounts, draft recovery and write-authorization gate. Empty dates no longer fall back to today on save, though new entry forms still initially select today. All required entries are marked with an asterisk; a failed Save gives an inline error, highlights/focuses the offending input and leaves the draft open. Failed form validation does not add a new payment/person or a transaction. The Move to Transactions form for Daily Card Exp also validates before mutation and displays the fixed Cashflow category.

### Implementation map

- `www/index.html`: `txForm`, `txClearValidation`, `txFieldError`, `cfToggle`, `refreshCats`, `saveTx` enforce the web input contract. `ccAddTxnForm`, `caType`, `caCats`, `ccAddTxn` enforce the equivalent manual card-move rules. Person/direction generate description through the existing `cfFix` helper. Original accounting logic remains unchanged.
- `xTx` prepares each unused Category cell with the formula `IF($E7="Cashflow","Cashflow","")` (adjusted per row). Existing Cashflow rows use the same formula. The dependent category dropdown is still editable for other types and follows the Settings category table. Required validations use stop errors, except optional Payment (a suggested list, not a blocking check) and Notes. Date must be a valid Excel date serial, Amount numeric, Description nonblank unless Cashflow, and Person/direction required for Cashflow. Conditional formatting flags missing/invalid mandatory fields only for started rows, excluding the prefilled Category formula from the started-row count.
- Excel's one editable Category cell cannot simultaneously retain a formula after a user overwrites it in a macro-free XLSX. New prepared rows auto-populate when Type becomes Cashflow. If a previously categorized normal row changes to Cashflow, reselect Cashflow from the dropdown; a red indicator warns about the former category. The Excel importer always normalizes Cashflow categories in new marked exports and reports the number normalized when necessary. No macro or new visible column was added.
- `X_TX_REQUIRED_V1` in hidden Transactions R1 identifies the new validation format. R2 onward stores fingerprints of unchanged historical transactions with blank descriptions (date, type, category, amount, payment, notes). `xParse` validates required fields and only preserves matching historical blank descriptions. Existing unmarked Excel files retain legacy import compatibility so historical records are not lost. These metadata are not a security boundary. Deleting/pasting may bypass Excel's interactive validation; import checks still apply. Re-export after updating to receive the new data validations and formulas.
- `XSheet.xml` supports non-blocking suggested list inputs via the `quiet` flag. All formulas continue to be hidden under password-free sheet protection; no sensitive or secret information should be stored in hidden metadata.
- README and the in-app How to Use guide explain the updated workflow. `www/sw.js` uses the automatically regenerated build hash. The APK and PWA share the same app logic. No change to platform resources, signing, Google Drive, assets, schemas, dashboard or salary calculations.

### Verification

- Source build/manifest/privacy/Capacitor checks; 215 existing project regression checks; 32 targeted web/Excel mandatory field and round-trip tests; 20 category tests; 8 Cashflow formula tests; 8 draft recovery tests; 8 service-worker tests; 8 card-move validation tests.
- Actual edited workbook recalculated with LibreOffice (formula caches deliberately cleared to force independent calculation): 12 cell assertions plus successful seven-record reimport. Two new Cashflow entries automatically populated Category, untouched Category stayed blank, and a normal Expense row remained editable. Test balances Given 10,000, Received 5,075 (including the preexisting receipt), Net 4,925. No #VALUE! errors in the tested person summary.
- Native Microsoft Excel UI, live Google sign-in and installed APK on a physical device were not tested in this run. Excel desktop is recommended for editing the dependent dropdowns.
- Only three repository files changed: README.md, www/index.html, www/sw.js. Upload them to the existing GitHub repository or replace files from the complete source archive; retain all existing production signing credentials. Make a fresh Excel export after deployment. No private test entries or test workbooks are packaged.

## 26. Single category action and independent Investment categories — 29 December 2026

### User experience

- Transactions → Category has one Manage categories choice rather than the redundant Add new and Edit list choices.
- In Manage categories, a category has one Manage button. Its edit window exposes name, scope, Save and Delete (with confirmation); deleting preserves existing transaction names. The main window uses one final action: Done without a typed name, or Add & done when a new name is entered. The new category is selected on return to the transaction when eligible, retaining the amount/calculator, date, other inputs and draft.
- Settings → Budget & Categories shows independent Income, Expense and Investment groups. Category sharing remains explicit; a shared category may appear in more than one group but is one saved record.
- Excel Settings uses the same scope dropdown and Transactions uses a separate eligible list for each type. Cashflow remains automatic and unchanged. Category, Date, Type, Amount, Description/Person/Direction validation from the preceding release remains in place.

### Category scopes

| Stored kind | Income | Expense | Investment |
|---|---|---|---|
| Income | Yes | No | No |
| Expense | No | Yes | No |
| Investment | No | No | Yes |
| Both | Yes | Yes | No |
| Expense + Investment | No | Yes | Yes |
| Income + Investment | Yes | No | Yes |
| All | Yes | Yes | Yes |

Both intentionally retains its original Income + Expense semantics. Only categories with Expense eligibility have budgets or recurring expense entries; investment-only categories behave like income-only categories with no expense budget. Fresh ledgers have Other Investment. The migration adds Investment eligibility to previously used Expense/Both categories (including pending investment selections and any existing Saving category). Unrelated expense categories are not widened, and existing transactions, category budgets and history remain intact. Historic deleted categories remain readable without being recreated. JSON state records categorySchema=2 so explicit later edits are not overwritten by re-running the migration. Legacy Excel imports still accept the former Expense/Both rule; the imported scope is upgraded based on old recorded investment entries when the old category sheet is present.

### Implementation map

- `www/index.html`: CAT_SCOPE, CAT_KINDS, catAllows, catTxKind, catMergeKind, catUpgradeLegacy, seedState, migrate, sanitize. These define the canonical eligibility contract and old-data migration.
- `refreshCats`, `catPick`, `catListForm`, `catListAction`, `catQuickManage`, `catQuickAdd`, `catQuickEdit`, `catQuickDel`, `catListDone` provide the simplified category workflow and preserve draft/selected category. Actual write actions continue to use the existing PIN authorization gate. The category name Cashflow is reserved for automatic Cashflow entries.
- `saveTx`, `caCats`, `ccAddTxn`, pending-approval/group/category suggestion flows and transaction filtering use the transaction type directly; Investment no longer falls back to Expense. The salary-generated income category can merge Income into a pre-existing scope without losing its eligibility for other types.
- `vBudget`, `catForm`, `saveCat`, `recurSweep` use expense eligibility to display/count budgets and schedule recurring expense entries. Removing Expense eligibility removes the associated expense budget and schedule. The general financial calculation logic and salary tracker are unchanged.
- `xTx`: hidden Transactions column S contains the dynamic Investment category list, N and O retain Income and Expense lists respectively. P1 contains X_CATEGORY_V2. Data validation and invalid-category conditional formatting follow the separate lists. Existing original type/category pairs and required-description metadata remain in their existing hidden columns.
- `xSettings`: hidden Settings column O contains the Investment position helper and version marker. M/N serve Income/Expense as before. Scope-aware expense formulas and totals include Both, Expense + Investment and All, and omit Investment-only and Income + Investment. The Category Type dropdown exposes all seven kinds. The workbook has the same five user-visible sheets and no new visible technical columns.
- `xParse`, `xApply`: recognize V1 and V2 category markers, validate the selected scope, keep historical category/type pairs, and preserve V2 explicit assignments. Legacy workbooks remain importable. Re-export to obtain the new lists and scope-sensitive formulas.
- `www/sw.js` cache version was regenerated by the existing build script; README and the in-app guide updated.

### Verification

215 project regression checks (Investment test updated to use the independent default), 31 targeted investment checks, 32 preceding transaction-validation checks, 8 draft tests, 8 Cashflow formula tests, 3 single-action menu/draft tests and 8 service-worker checks. Independent LibreOffice calculation verified the three new category list populations and expense-only budget totals after changing an Expense category to Investment. The edited workbook reimported without errors, and an actual old exported workbook imported and migrated its existing investment category to Expense + Investment. Source verification passed. Native Microsoft Excel interactive dropdown behavior and physical APK device tests were not performed in this run.

Only README.md, www/index.html and www/sw.js changed. Upload those to GitHub, or use the complete source archive. Keep signing keys private. Export a fresh Excel workbook after deploying.

## 27. Final four category scopes — 29 December 2026

This section supersedes the seven-scope configuration described in section 26. Both the app and the Excel Settings Type dropdown now expose exactly these four values in this order:

| Scope | Income | Expense | Investment |
|---|---|---|---|
| Income | Yes | No | No |
| Expense | No | Yes | No |
| Investment | No | No | Yes |
| Expense+Income | Yes | Yes | No |

Cashflow remains a separate transaction type with its automatic Cashflow category; it is not an editable category scope. The single Manage categories action and Done / Add & done behavior are retained. Expense and Expense+Income are the only scopes with expense budgets and recurrence. Investment is independent.

### Data migration and backward compatibility

Category names, existing transactions, amounts and expense budgets are preserved. Old scopes are normalized as follows: Both / All → Expense+Income; Expense + Investment → Expense; Income + Investment → Income. Existing Investment-only categories are unchanged. Existing investment transactions that used an older combined category remain in the ledger and can be edited as historical entries. New Investment entries must select or create an Investment-only category; no new duplicate categories are created automatically. A category cannot be shared between Investment and other types in the new model. Attempting to add an incompatible duplicate prompts the user to choose a different name or edit its scope. If an Investment-only category is already called Salary, automatic salary income uses a distinct Salary (Income) category instead of overwriting it.

### Code changes

- `CAT_SCOPE`, `CAT_KINDS`, `catNormalizeKind`, `catAllows`, `catKindOptions`, `catMergeKind`, `catUpgradeLegacy`, `sanitize`: define exact four scopes, normalize historical data, and preserve old category names/transactions. Ledger categorySchema is now 3.
- `catQuickAdd`: shares Income and Expense only, prevents incompatible Investment combinations. All type-based dropdowns and validation use these canonical scopes. `salSync` resolves a conflicting Investment-only Salary category without converting it.
- `xTx`, `xSettings`: use existing hidden Income/Expense/Investment list helpers and scope formulas, with the new four-value Settings dropdown, budget calculations and V3 markers. No additional visible worksheet or column.
- `xParse` and `xApply`: accept older V1/V2 exports; retain older Investment eligibility for valid V1/V2 rows during validation and normalize retired category scopes on import. The V3 format validates the new category values. Original historical type/category pairs remain compatible.
- README, workbook and in-app help describe the new contract. The service worker's cache hash is generated by the standard stamping script.

### Verification

215 regression checks and 24 dedicated four-scope tests passed. An actual edited workbook was independently recalculated in LibreOffice: changing Expense to Expense+Income populated both lists, preserved the expense budget total, and successfully reimported the new Income entry. Actual V1 and V2 workbook imports were also tested. Service-worker and project source checks passed. Native Excel interactive UI and physical APK testing were not performed. Update both web and Android versions before sharing data through Drive: an older app build may not recognize the new stored Expense+Income label. Fresh Excel exports are required to receive the four-scope dropdowns and V3 validation.

Only README.md, www/index.html and www/sw.js have changed. All other repository files are unchanged.

## 28. Cashflow description autofill — 29 December 2026

**Build:** `local-d59d2e6f0062` · **Distribution:** FinanceLedger-GitHub-Ready-Cashflow-Description-Autofill.zip

The main transaction editor and Excel Transactions sheet use the same shortcut rules. Cashflow is the fixed category when Type is Cashflow. The Description field is optional for Cashflow.

| Description | Cashflow direction | Person |
|---|---|---|
| Received from Rahul | Received | Rahul |
| Given to Rahul | Given | Rahul |
| Rahul | User must select Given or Received | Rahul |
| Given to | Given | User must enter a person |
| Blank | User must select Given or Received | User must enter a person |

Full prefixes are case-insensitive. Neither amount sign nor a name alone establishes the direction. The user can enter direction and Person without a description. A complete shortcut conflicting with a manual direction or person is blocked; correct or clear the shortcut before overriding. A saved Cashflow description remains canonical (Given to / Received from + person). Payment and Notes remain optional. Non-Cashflow fields follow previous validation.

### Implementation and maintenance

- `cfDescriptionParts`, `cfSamePerson`, `cfResolveFields`: parse a shortcut, normalize the direction, fill missing fields and reject invalid or conflicting explicit direction/person combinations.
- `txForm`, `cfToggle`, `cfHintApply`, `saveTx`: show optional Description for Cashflow, populate direction and existing or draft-new person live, retain explicit fields if no shortcut is provided, validate before saving. The main Cashflow form and Transactions use the same editor. Existing entries open with their saved direction/person and a blank optional shortcut so editing remains straightforward. The existing Daily Card Move form is unchanged.
- `xCfDescDirection`, `xCfDescPerson`, `xTx`: hidden Excel formulas in prepared Transaction rows D (Category), I (Cashflow), J (Person) support edits; I/J also follow Description in existing rows. The first 20,000 rows retain dependent validation and red missing/conflict indicators. Normal non-Cashflow rows remain blank in I/J. No macro, added visible sheet or column.
- `xParse` reads the hidden Cashflow description inference v1 marker in Transactions T1 and formula ownership. It independently recomputes generated I/J fields from Description, accepts manual inputs, and flags explicit conflicts. Older workbooks retain compatibility and can resolve missing direction or Person from the shortcut. Backup and import preview remain unchanged.
- Excel cannot automatically restore an overwritten formula in an unlocked input cell. If the user manually replaces D/I/J, the cell is a manual input until the formula is restored or a fresh export is generated. Changing a previously categorized row to Cashflow may require choosing Cashflow in D. Import normalizes this category. Spreadsheet formula hiding is not encryption.
- Only `www/index.html`, `www/sw.js`, and `README.md` changed. All 34 source files are present; no signing material, personal data or test fixtures are bundled. The build stamp refreshes the service worker without changing the PWA, package ID or signing key.

### Verification

- 215/215 regression checks passed, plus 34/34 targeted shortcut checks.
- An actual exported XLSX was edited in prepared rows with direction/person formulas retained or manually overridden. Formula caches were removed, then independently recalculated in LibreOffice. A full Received phrase, a full Given phrase, a bare name + manual direction, a blank description + manual direction/person and a non-Cashflow row all recalculated correctly. Untouched rows stayed blank.
- The Cashflow summary calculated Given 10,350, Received 5,200, net 5,150; Rahul 10,000 Given, 5,200 Received, 4,800 net. Reimport preserved all seven test transactions without skipped rows. The original double-space name was preserved.
- The public-source project verifier passed. Physical Android APK installation and Microsoft Excel desktop GUI were not exercised in this environment. LibreOffice XLSX re-save may strip native dependent validation lists; use a fresh app export for editing in Excel. Exported file size grows because direction/person formulas are prepared through row 20,000.

## 29. Short Cashflow description prefixes — 29 December 2026

**Build:** `local-fea60e98225e` · **Distribution:** FinanceLedger-GitHub-Ready-Cashflow-Short-Phrases.zip

Short prefixes now work alongside the original full phrases in the shared transaction editor and fresh Excel export.

| Type | Description | Category | Direction | Person |
|---|---|---|---|---|
| Cashflow | Given Ram | Cashflow | Given | Ram |
| Cashflow | Given   Ram | Cashflow | Given | Ram |
| Cashflow | Received Ram | Cashflow | Received | Ram |
| Cashflow | Given to Ram | Cashflow | Given | Ram |
| Cashflow | Received from Ram | Cashflow | Received | Ram |
| Cashflow | Ram | Cashflow | Select manually | Ram |
| Cashflow | Given / Received | Cashflow | Given / Received | Enter manually |

The user must choose the Cashflow transaction Type. Other transaction Types are never changed by their descriptions. Full prefixes take priority, direction words are matched case-insensitively at a word boundary, and leading/trailing or multiple separator spaces are accepted. The saved Cashflow description remains canonical. Incomplete descriptions still require missing fields; a conflicting manual direction or person is rejected. Payment and Notes remain optional.

- `cfDescriptionParts` now recognizes the first complete direction word and strips the optional to/from prefix. It feeds live form inference, save validation and workbook import.
- `xCfDescDirection` and `xCfDescPerson` generate matching native Excel formulas. Full prefix matches take precedence over short ones; preserve raw name spacing where possible. Fresh exports contain the formulas and all existing validation rules. Workbook rows whose formula cells are overwritten still need manual inputs or a fresh export.
- Existing workbook import can resolve shorthand using the updated parser, but re-export an Excel file to upgrade the sheet's live formulas.
- Only `www/index.html`, `www/sw.js` and `README.md` changed. All 34 required files are retained. No new visible worksheet, new category, dependency, signing change or migration is needed.

Verification: 52/52 targeted checks passed. A real exported workbook was edited and recalculated in LibreOffice without formula caches. Short and long phrases, repeated spaces, mixed case, bare names with an explicit direction, a double-space person name, a non-Cashflow description and blank rows all behaved correctly. The Cashflow report showed Ram's net balance of 4,500 and all nine transactions were successfully reimported. The project source verifier passed. Native Microsoft Excel and physical Android testing were not performed.

Full regression: 215/215 checks passed on this build.

## 30. Excel chart, Cashflow Person dropdown and reversible row deletion — 30 December 2026

### Graphs
- `xChart` supports native horizontal bar charts with category axis on the left, value axis below and category order reversed so the highest ranked category appears at the top. `xDash` opts the Top Categories chart into horizontal bars to match the web dashboard. The existing monthly and annual three-column-plus-balance-line charts, underlying chart series and calculations are retained.

### Cashflow Person
- Fresh workbooks display an alphabetically sorted list of people in Transactions column J when Type is Cashflow. The data validation points to the same-sheet hidden W lookup range, avoiding Excel's cross-sheet list restriction and the 255-character inline-list limit; this also supports names containing commas.
- Select an existing name, or type a new name and confirm the Excel warning. The list represents people saved in the ledger when the workbook was exported; re-export to refresh it with new people. A non-Cashflow row offers a blank list; a pasted or warning-overridden non-Cashflow Person is flagged and rejected during import.
- Explicit Given/Received short and full prefixes still auto-fill direction and Person on formula-enabled rows. Ordinary Excel Description text no longer becomes Person automatically. Select or type Person separately. Web app shorthand, including bare-name inference, remains unchanged. Selecting a name replaces its editable autofill formula (a macro-free Excel constraint). Correct conflicting shortcut text before replacing a selection.
- Transactions T1 has Cashflow description inference v2. `xParse` recomputes explicit shortcut formulas rather than trusting stale formula caches, requires an explicit Person for arbitrary Description text, and retains V1/older workbook compatibility.

### Remove wrong Excel entries
- Transactions shows **Row action** immediately after Calculation expression (physical column U, because L:T are hidden). Choose Delete to exclude the row. Keep or blank restores it before import. Deleted rows remain visible and muted so the action can be undone. Use the table filter on Row action if necessary; do not physically delete entire worksheet rows, which also contain hidden technical data.
- V1 row-action marker in V1 and protected Active date formulas in V make the date/year selectors, counts and period reports ignore marked entries. SUMIFS/SUMPRODUCT aggregations include a not-Delete condition for transaction, category, budget and Cashflow figures; Person_Order also excludes deleted rows. Row action is an unlocked validated input, and hidden formula/lookup columns remain protected.
- `xParse` checks the action, ignores Delete rows before checking their input validity, and reports the excluded count in the existing protected replacement preview. The normal import confirmation and recovery backup remain in place. Older app versions cannot interpret the new Row action format; upgrade the app before importing or syncing a fresh export. Older workbooks still import normally.

### Verification
- Project public-source verifier passed (HTML/JS syntax, PWA build/cache stamp, manifest/icons, privacy parity and Capacitor configuration).
- Generated a real sample XLSX using the in-app writer and inspected native chart type/axes, Person list validation and source names, row action table/filter, Active date, Person_Order and summary formula references. VM-based import checks passed for full round-trip, marking Income/Cashflow rows, restoring via Keep/blank, invalid action, missing Person, manual selection, both explicit Cashflow shortcuts, skipping an invalid deleted row, and V1 compatibility.
- Independently recalculated an edited sample workbook with all formula caches removed in LibreOffice: deleted the ₹50,000 Income and ₹10,000 Given rows. Result: income 0, expense 3,500, investment 5,000, net Cashflow -5,000, overall balance -3,500, three retained transactions. Rahul showed Given 0 / Received 5,000 / Net -5,000 (you owe). Dashboard, Transactions and Cashflow had zero formula errors.
- Native Microsoft Excel interactive dropdown behavior and installed Android APK were not tested. Re-export after updating; retain a private JSON backup. The LibreOffice recalc workbook was test-only and is not distributed. No real ledger data or test workbook is included.

## 31. Returning Google Drive sign-in and safe initial import — 30 December 2026

- The Google login gate waits for the initial Drive lookup. A verified existing `Finance_Ledger_Sync.json` dismisses the gate and renders Dashboard directly. Only **Later** and **Import from Google Drive** appear in the initial prompt, headed “Google Drive ledger found”. No welcome overlay, profile setup, optional-tab setup or automatic Settings navigation follows. The existing profile and optional-tab preferences are restored with the imported ledger. Settings remains available manually.
- `skipExistingDriveSetup` persists completion on the local auth record (`profileDone`, `skipDriveOnboarding`), prevents queued onboarding and does not write ledger settings. It also applies when an initial existing ledger is detected while connecting from Settings.
- `syncRun` persists `initialPending` when an unlinked device finds a remote ledger. Later dismisses the prompt without uploading/downloading; background sync and reconnect are paused even after reload. Local edits remain dirty and local. Settings → Sync now reopens the initial import prompt. Force-local requests on an unlinked existing ledger are blocked, even if a stale button invokes them. If the previously found remote disappears, no replacement file is created by a deferred/explicit import.
- Explicit initial import goes through `commitProtectedImport` under `syncApplying`, validating the remote payload and storing the user's prior local data in the existing recovery JSON. Bad/missing remote data, network errors and inability to save the recovery checkpoint leave the local ledger intact and the initial decision pending. A successful import sets `linked=1`, clears `initialPending`, reconciles the entry year, and resumes ordinary revision-based sync. It does not modify the imported profile name. 
- New accounts with no remote ledger still create one and use the normal welcome/profile/tab setup. Guest onboarding remains unchanged. Already linked devices with genuine simultaneous local and remote changes retain the established three-way conflict prompt (Later / Import from Google Drive / Continue with App Data). This is a deliberate distinction from the initial login prompt. A selected local replacement is never available during initial login.
- Disconnect/reset/logout clears the pending state as part of the standard connection reset. The connection/status labels distinguish waiting for first import from a normal pending upload.

### Verification
`npm run verify:source` passed. Added `npm run verify:drive` (Node VM, mock tokens, mock Drive API/account, synthetic ledger data) with 24 checks of existing-login prompt, returning/guest/new onboarding, paused background sync, persisted state, explicit import and local recovery, malformed/missing remote, backup failure, blocked stale force-local, profile/tab preservation, linked-device conflict and missing optional account metadata. It performs no real network or account access. Live Google OAuth popup/device sign-in and physical Android APK were not exercised; verify with a disposable account/test ledger after deployment. Prior Excel chart, validation and row-action changes remain in this release.

## 32. Form history privacy and logout cleanup — 30 December 2026

### Issue
The reported Amount suggestion menu contains previously entered numeric values even though the transaction ledger is empty after guest logout. The Amount control is a plain text calculator input, not an app-owned list or datalist. The screenshot is consistent with browser-managed form history. The browser can retain individual form values independently of the application's localStorage. The investigation also found transient UI state (transaction filters, selected person, card search, selections and other properties) was not fully reset on clear/logout.

### Changes
- All 55 editable input/textarea templates now emit `autocomplete="off"` and a fresh input `name` using `privateInputName()`. The names are non-reused within a session and the namespace rotates after successful logout or local ledger reset. Original DOM IDs, value expressions, validation/event handlers, input modes, calculator logic and actual select controls remain unchanged. Numeric fields additionally request no autocorrection, autocapitalization or spellcheck.
- `freshLedgerUi` constructs clean ledger-scoped view state. `resetLedgerUi` discards the prior state, stops delayed guide setup, changes the form-history namespace and drops the in-memory Excel export buffer. It runs only after successfully saving cleared ledger data in logout, Clear everything, forgot-PIN local erase and rescue reset. Existing draft and recovery-checkpoint purge routines remain intact. The saved date-grouping preference and other device presentation preferences remain; actual person, category and payment data is derived from the newly seeded ledger. Guest and new Google login begin on Dashboard.
- Native `MainActivity` marks the app's WebView and its descendants as excluded from system autofill on Android API 26+ and disables legacy WebView form saving below that API. This is app-specific; it does not modify the device's passwords, browser history or OS keyboard dictionary. The same generated markup is used by both web/PWA and Android.
- An app cannot guarantee clearing browser-managed autocomplete history or third-party keyboard suggestions. Some clients may ignore web hints; existing browser/autofill history may need to be removed manually. This is not a ledger storage deletion failure and no claim is made that the update deletes external browser data.

### Validation
- `npm run verify:source`: passed syntax, cache/build, manifest/icons, native template and privacy checks.
- `npm run verify:drive`: all 24 existing mocked Google login / sync checks passed.
- `npm run verify:privacy`: 14 offline checks passed, including all 55 editable markup templates, unchanged select controls, blank new amount, arithmetic 120+80, different field identifiers, actual seeded logout clearing custom options/UI filters/drafts/recovery/export buffer, clean guest re-entry, retained default options and Clear everything behaviour.
- Reviewed Capacitor BridgeActivity/Bridge methods and Android's API-26 autofill inclusion flag against their source/docs. Actual Chrome/Safari autofill UI and physical Android build/device were not tested in this environment; verify the fresh exported APK/web update on the affected browser. Prior Excel and Drive improvements are retained.


## 33. Deployment support files and release regression gates — 30 December 2026

- Updated all three workflows (`.github/workflows/deploy-pages.yml`, `build-apk.yml`, `release-play.yml`) to run the same offline regression suites after public-source verification and before optional OAuth injection and packaging. A failing assertion stops deployment/build. The final packaged-source verification remains in place.
- Added `scripts/verify-excel.js`: 18 synthetic checks of generated native chart XML, existing-Person list, Row action/filter and summary formulas, and the grid-based import logic including invalid, restored and deleted rows, explicit shortcuts and legacy V1. No real workbook or ledger is stored by this suite; it does not exercise Microsoft Excel's UI or calculation engine.
- `package.json` provides `verify:excel`, `verify:regression` (Excel, Drive, form privacy), and `verify:all` (public-source preflight plus regression checks). `scripts/prepare-android.js` runs all three tests before creating or synchronizing the local native project. `scripts/verify-project.js` additionally checks that the native autofill guard and regression suites exist.
- Both public privacy pages are updated together to explain that the app opts out of form history but cannot remove data managed separately by a browser or keyboard. The HTML build ID and service-worker cache are restamped after changes to the web assets. No change to the application ID, manifest, signing credentials, dependencies, icons or native plugin contract is required.
- `README.md` and `PLAY-STORE-GUIDE.md` explain the shared release gate, local verification command and remaining manual testing. Keep the complete repository tree, including hidden `.github` workflows.
- These are source-level and offline synthetic test gates, not live Google sign-in, Excel UI, Gradle compilation, device installation or actual publication. Validate those on the target browser and Android devices before a production release.


## 34. Excel Row action: blank or Delete, with strikethrough — 30 December 2026

- Fresh Transactions sheets have an empty Row action by default. The list validation for U7:U20000 offers only Delete and permits clearing the cell back to blank. Use Clear Contents (or Delete on the keyboard) to undo a pending deletion before import. Keep is no longer offered in the new dropdown or current instructions.
- Selecting Delete conditionally formats B:K and U (every visible transaction input and action cell) with a muted grey fill, muted font colour and native Excel font strikethrough. The differential style serializer emits `<strike/>` only for the new deletion format. Existing validation-warning and type/amount rules remain suppressed on marked rows. Clearing the action automatically restores normal formatting and calculations. The strike crosses the cell contents, not the blank space between them.
- Preserve the V1 row-action marker and import interpretation so previously exported workbooks still recognize Delete and legacy Keep. This avoids a format migration; Keep is treated as the older equivalent of blank by the importer only. No physical rows, records, or hidden metadata are removed by an Excel selection; exclusions and protected import/recovery remain unchanged.
- Updated the app's usage guide, workbook instructions, README and regression tests; restamped the service worker. No Android native, workflow, dependency, signing or manifest update is required for this Excel-only change. Re-export a workbook after updating.

Verification: `npm run verify:all` passed the source preflight and all 60 offline regression checks (22 Excel, 24 Drive, 14 form privacy). Also generated an actual sample XLSX in memory and inspected the Transactions XML and referenced differential style: Delete-only list, allowBlank=1, stop-error validation, conditional rule covering B7:K20000 and U7:U20000, and native font strike. Interactive Microsoft Excel rendering was not exercised here.


## 35. Excel Delete column: Blank or Yes — 30 December 2026

- Rename Transactions column U from Row action to Delete. Initial cells are truly empty. Native list validation for U7:U20000 offers the two explicit choices Blank and Yes; a cleared cell is also valid and means no deletion.
- Yes controls the existing muted-grey strikethrough formatting across all visible transaction cells. Blank (the selectable text) or an empty cell restores formatting and inclusion. Replaced every prior Delete flag criterion in active dates, Person_Order, transaction/report sums, category totals, Cashflow amounts and formatting with Yes. All other calculations and protection remain unchanged.
- The importer identifies the new or legacy column by its header and checks its corresponding values: new Delete accepts empty/Blank/Yes; legacy Row action accepts empty/Keep/Delete. A missing or duplicated header in a marked workbook is rejected. The original row-action marker intentionally remains so older app builds reject the renamed header rather than silently overlooking deleted rows. Current builds continue to import older workbooks.
- Updated instructions in the app, workbook and README, the Excel regression suite and service-worker stamp. Re-export after deployment. No change to the Android wrapper, existing CI workflow, app identity or dependencies is needed.

Verification: source preflight and all 65 regression checks passed (27 Excel, 24 Drive, 14 form privacy). A fresh sample XLSX generated in memory confirmed the Delete header, empty default cell, Blank/Yes list with allowBlank=1 and stop validation, the Yes-triggered whole-visible-row native strikethrough differential format, and absence of the old Delete flag criteria across all five worksheets. Interactive Microsoft Excel UI and actual device deployment were not tested.


## 36. Dark-red Excel required-field highlights — 30 December 2026

- In Transactions, the required and conflicting-input differential format uses dark-red fill `8B1E2D` and bold white text `FFFFFF`. Missing or invalid date, Type, Description, Category, Amount, Cashflow direction and Person are flagged by the existing conditional formulas. The same warning style is used for conflicting Cashflow shortcut values, irrelevant Cashflow fields and nonmatching category values.
- Existing started-row logic leaves untouched rows unhighlighted. Optional fields retain their ordinary style. Valid Income, Expense, Investment and Cashflow formatting remains unchanged. Delete = Yes still disables all required-field warnings and applies the muted strikethrough to the marked row. No validation values, formulas or import behavior changed.
- Updated the Excel regression checks, app/README guidance and service-worker cache stamp. Export a fresh workbook after deployment.

Verification: source preflight and all 70 offline checks passed (32 Excel, 24 Drive, 14 form privacy). Also generated a fresh sample XLSX in memory and validated the dark-red/bold-white differential style, all 11 warning-rule references and the Delete = Yes suppression condition. Interactive Microsoft Excel rendering was not exercised.


## 37. Excel Delete No/Yes and default Payment UPI — 30 December 2026

- Transactions column U now defaults to No in every prepared row and offers exactly No and Yes. Yes keeps the previous strikethrough and report/import exclusions; No or a cleared cell restores the row. The importer also accepts legacy Blank in the previous Delete-column format and Keep/Delete in older Row action workbooks.
- New manual transaction forms (all four Types, web/PWA/Android) start with Payment mode UPI, via a shared DEFAULT_PAYMENT constant. Explicit choices remain editable, and opening an existing record preserves its saved payment mode, including an intentionally empty value. Messages, salary-generated transactions and card-derived transactions retain their actual source payment details rather than assuming UPI.
- Excel copies existing saved payment values as before; prepared new rows have editable plain UPI in F and No in U. A protected defaults marker in V2 identifies these prefilled rows. Updated the started-row conditional-format formula and marked-transaction importer so defaults alone do not count as actual transaction input. Other payment-only values, partially filled rows and cell errors still require review. Older exports without the defaults marker retain their previous validation behavior.
- Updated current guide text, README, Excel and form-privacy regression tests and synchronized the HTML/service-worker build stamp. Re-export an Excel workbook after updating.

Verification: source preflight and all 85 offline regression checks passed (43 Excel, 24 Drive, 18 form/privacy). The tests include a full prepared 20,000-row transaction grid, with 19,989 default-only sample rows correctly ignored, partial and error inputs still rejected, existing blank/Net Banking preserved, new UPI and user-edited modes round-tripping, and both legacy deletion formats. Generated an actual sample XLSX in memory and verified No in U7/U12/U20000, UPI in F12/F20000, Net Banking in the existing F7 row, the hidden defaults marker and No/Yes list validation, and the dark-red and strikethrough rules. Interactive Microsoft Excel, live Drive and device installation were not tested.

## 38. Live Excel reports, list sources and graphs — 30 December 2026

This release supersedes references above to snapshot person/payment lists and re-exporting to refresh summaries. Export a fresh workbook once after installing this release. Regular edits to prepared input rows then recalculate in the workbook; no macros, external links or repeat exports are required.

- `xTx`: hidden classic-formula first-occurrence and rank helpers produce compact, alphabetically ordered, type-specific category lists (from editable Settings rows), the active Cashflow Person list (names removed when no active row remains), and the Payment list (exported/custom/default choices plus newly typed modes in active rows). `xCf` uses the same Person source and keeps its direct signed-amount totals. Selection warnings still permit new Person names and normal entry of new Payment modes.
- `xDash`: the name heading, all-time and selected-year figures, month-by-month totals, category ranking/share and full year-wise table calculate from live input. The category table also retains active historical expense names that are no longer eligible in Settings. Category and year reports are placed side by side so their reserved rows do not create a blank gap between reports. Both year selectors have at least 128 distinct-year slots. The three native charts read direct formula-cell ranges: the monthly graph covers the selected year, the horizontal category graph reads the top 12 ranked rows, and the annual combination graph uses a rolling window of at least 12 recorded years (or existing year count plus four). L3 defaults blank (latest year) and permits choosing an older end year. The annual source uses hidden NA() markers only for unused graph points, to avoid plotting fictitious zeroes. These intentional hidden markers are not report errors. Direct range references were chosen after independent recalc testing showed that named chart ranges did not update reliably in LibreOffice.
- `xSal`: revision calculations use the prior chronological salary month rather than a static export snapshot; newly entered months and financial years are recognized. The calculated revision and FY reports have slots for all existing and 48 additional monthly records. Links jump directly to each section; unused dated input rows and unused report rows remain blank.
- Bounds: Transactions remain prepared through row 20,000, the 500 spare Settings category rows remain, and the new helper lists reserve at least 512 persons, 256 payment modes and 256 historical expense names, increasing for larger ledgers. Capacity warnings protect person/payment/category views. Use prepared rows instead of inserting or deleting entire worksheet rows. Confirm Formulas → Calculation Options → Automatic when needed. Currency display formats remain fixed at export. Excel cannot restore an autofill formula overwritten by the user. Saving Excel does not update the app or Drive until the file is imported using the existing protected import flow.
- All five app sheets, past-format import compatibility, password-free protection, Delete No/Yes with strikethrough, required dark-red highlights, and default UPI remain. Reports disregard deleted rows. The service-worker stamp and current help text are updated; no native Android, signing, dependency or workflow changes.

Verification: 92 offline regression checks passed (50 Excel, 24 Drive, 18 form/privacy), plus source preflight. Independently edited a sample XLSX and removed its old formula caches before LibreOffice recalculation. It recognized Travel as the newly highest-ranked expense (10,000), Wallet as a new payment choice, Aaron and Zara as live alphabetic people while Rahul was removed, 2026/2027/2028 as recorded years, a 2027 balance of −10,500 and an updated salary financial-year summary for 2025–26 and 2026–27. All three chart series caches were inspected and reflected the new values without re-exporting from the app (monthly Jan expense 10,000, category Travel 10,000, annual balance 41,500 / −10,500 / 20,000). No formula errors were found except deliberate hidden NA() chart-gap markers. Microsoft Excel's interactive dropdown/rendering, live Drive and installed Android were not tested. The synthetic QA workbook is not part of deployment.

## 39. Category signs on the dashboard

Top Categories ranks selected-year net spending and shows its negative effect on the balance. The Categories panel already receives signed all-time balances from agg. Both web labels and tooltips now use the same convention. A partial refund reduces net spending. The selected-year list still includes only categories with positive net spending. The Excel category report and horizontal chart use signed impact in column C, while ranking and percentages use the original expense amounts. This supersedes the positive chart example in section 38. Ledger entries, budgets, total spending, Cashflow accounting and import logic are unchanged.

96 checks passed. Generated XLSX inspection confirmed a sample expense of 3,500 yielded a −3,500 chart point, 100% category share and 3,500 total spending.

## 40. Spending-positive category charts

This supersedes section 39. Top Categories uses the original yearly spending amount. Categories negates the all-time balance once for display as net outflow. Red remains outgoing and green remains incoming. Both tooltips follow the display values. Excel category amounts, chart caches and percentage formulas use the original spending sign. No changes to accounting, import, filters or trend charts.

## 41. Cashflow lending signs

This supersedes earlier descriptions of transaction-level Cashflow signs and colors. Given is positive and Received negative in the web transaction list, Excel transaction exports and lending reports. The direction controls the sign even if an entered amount or legacy workbook uses the opposite sign. Existing data is not bulk rewritten. A historical amount inconsistent with its direction is interpreted by direction. Non-Cashflow transactions retain their own rules.

Person balance = Given minus Received. Positive means they owe you, negative means you owe them, zero means settled. An aggregate or filtered period is a net for that selection and does not settle individual debts. The Cashflow category uses green for positive and red for negative. Total Given and Received remain unsigned. Overall cash balance subtracts lending net. Date groups use lending net in Cashflow-only views and cash impact in mixed views. Excel category expense signs and live recalculation are unchanged.

The service worker and web build stamp are synchronized. A new export gets the new transaction signs. Older workbooks still import by direction. Offline regression checks cover web labels, signs, balances, chart tooltips, formatting, and legacy import.

## 42. Cashflow display formatting

Positive Cashflow amounts display without a plus sign. Negative amounts retain the minus sign. Web rows, person balances, grouped totals containing Cashflow, chart tooltips and Excel Cashflow formats follow this convention. The lending calculation, saved values and import behavior are unchanged.

## 43. Negative Cashflow status

The Cashflow summary, filtered transaction balance and all-time lending card use cfBalanceBadge. Negative values display “Needs to pay”. Positive and zero states follow section 44. No changes to lending calculations or exports.

## 44. Positive Cashflow status

The Cashflow summary, filtered Cashflow transaction balance and all-time lending card now display “Needs to receive” for positive values and “Needs to pay” for negative values. At zero, only the main summary shows “Net zero”. Amount formatting and calculations are unchanged.

## 45. Responsive dashboard overview

The shared overview appears above both details tabs. All-time metrics moved from the repeated lower summary to the balance and details panels. The monthly and annual panels use their own transaction counts, balances, and drill filters. The overview stacks at 960px and switches the inner grids to a single column at 350px. All-time and annual ratios show a dash without positive income. Both expense bars share one gradient. Fill is limited to 0–100% while the label shows the actual ratio. Only the all-time Cashflow tile shows payment status on the dashboard. Monthly and annual tiles keep signed amounts and transaction links.

The offline suite checks generated dashboard content with 390px and 1440px width inputs, plus empty and zero-income states. Visual rendering was not verified.

Spending insights below All-time details uses the selected year. Select the top net expense category or highest-spending month to see its transactions. If the year has entries but no positive net expenses, the panel says so. All calculations run locally without AI.

In Settings, Excel and JSON export buttons, the budget Add button and the Remaining card use transparent backgrounds. The controls retain their borders and keyboard focus indicators.

## 46. Dashboard actions and desktop navigation

The dashboard indexes entries for each period, type and Cashflow direction while rendering. It keeps links for offsetting transactions and omits links without records. Comparison labels, recorded-year counts, ratios, targets and payment badges sit outside transaction links. Both trend charts use the dashboard filters. Legend buttons toggle visibility and tooltip rows for their own chart and keep one series visible.

Desktop navigation uses the sidebar breakpoint and a fine pointer. The Back button uses browser history with numeric view IDs. Filters, chart visibility and scroll positions stay in memory for up to 60 views. Reset and logout clear the view map. Dialogs have separate history entries. Mobile and native navigation keep their existing Back behavior.

Enabled buttons, dropdowns and clickable text share a pointer and rounded green hover outline. Text fields retain the text cursor. Labelled fields use a single outer border on hover and one focus outline. Standalone control selectors exclude descendants of .field, including nested date filters. Keep keyboard focus visible on separate clear buttons. Compact table actions and dropdown options use an 8px radius, and regular fields use 12px. Keyboard focus has a separate high-contrast outline. Native menu option rendering depends on the operating system.

## 47. Renaming categories

Settings and the transaction category manager share categoryEditError, renameCategoryRecords and renameCategoryViews. Names are trimmed. Blank values, reserved Cashflow and internal names beginning with two underscores, and duplicate category names ignoring case are rejected. Case-only renames of the same category are permitted.

A rename updates matching category references on non-Cashflow transactions and pending records. It preserves category budgets, repeat dates, amounts and descriptions. Only generated monthly merchant labels are renamed. Recurrence keys follow the new name to avoid duplicate entries. Renaming Salary as an income category also directs future automatic salary entries to its new name while it remains eligible for income.

After a successful save, update category selections in transaction filters, desktop history and parked form drafts. Prior exports and recovery backups keep their original content. Run npm run verify:all to exercise both rename paths and duplicate prevention.
