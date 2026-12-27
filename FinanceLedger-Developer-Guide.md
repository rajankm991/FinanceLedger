# FinanceLedger — Developer Maintenance Guide

**Baseline:** FinanceLedger-GitHub-Ready-Session-Draft-Recovery.zip  
**Build:** local-ee573ab214c5  
**Date:** 27 December 2026  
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

**Drilldown contract:** Period Income/Expense/Investment/Cashflow tiles filter that type and period. Balance/ratio tiles open relevant entries of all types. Overall Balance/Running net totals use cumulative through-date, not just that month/year. Given/Received filter direction separately. All-years overall uses all recorded entries (the UI start date comes from the earliest recorded transaction, not a hardcoded label).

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

- Given is stored as positive transaction amount; Received as negative.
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
- Schema changes require **all** of: `SAL_BLANK`, sanitizer and migrations (`salMigrateAnnexure`, `salCleanExtras`, `salCleanRowOrder`, `salRemovedKeys`), row controls, formula helpers, `xSal`, `xSet`, `xSalaryExtras`, `xParse`, `xApply`, JSON/Drive roundtrip and help.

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
| Dashboard | `xDash` | Calculated summaries/charts. Import must not treat formulas/totals as authoritative transaction data. |
| Transactions | `xTx` | Editable date, description, category, type, payment, notes, amount, Cashflow direction/person, expression. Derived chart or helper formula columns are not source data. |
| Cashflow | `xCf` | Formula-based person balances from Transactions; retain legacy compatibility with older standalone data. |
| Salary | `xSal` | Editable historical salary component inputs, metadata and formula outputs. |
| Settings | `xSet` | Editable profile/categories/budget and revision-related data, descriptions and treatments; preserve workbook headers. |
| FL Custom Salary Rows | `xSalaryExtras` | Record scope Month/Revision, effective month, description, treatment, annualized amount and derived monthly. |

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
