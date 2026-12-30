# Finance Ledger — Play Store release guide

Use the Play Console requirements currently shown for your account and app. This guide covers technical release setup, not a guarantee of policy approval or production eligibility.

## 1. Preserve your app identity

Keep the existing application ID in `capacitor.config.json` for updates to an already registered app. Do not use the debug signing key for production. If you are moving from a sideloaded debug APK to a Play-signed installation that uses a different key, export a complete JSON backup before changing installations; you cannot install incompatible signatures over each other.

The workflow uses Capacitor 8, Node 22, Java 21 and validates the generated target SDK. Confirm the current Play Console target SDK and other release requirements at submission time.

## 2. Configure signing

Set the following **repository Actions secrets** using your existing private upload key (or create one privately only for an entirely new release):

| Secret | Value |
|---|---|
| `ANDROID_KEYSTORE_BASE64` | Base64 of the private Play upload keystore |
| `ANDROID_KEYSTORE_PASSWORD` | Keystore password |
| `ANDROID_KEY_ALIAS` | Upload-key alias |
| `ANDROID_KEY_PASSWORD` | Key password |
| `PLAY_SERVICE_ACCOUNT_JSON` | Optional authorized publishing service account JSON |
| `GOOGLE_DEVICE_CLIENT_SECRET` | Optional Android Drive device-flow credential; see README |

The release workflow signs the generated AAB on the runner. Keep original signing material securely offline and out of the repository. Test-only `PRIVATE_DEBUG_KEYSTORE_BASE64` is separate. The configured device-flow credential is injected into the APK/AAB and can be inspected in the built app; source-repository secrecy does not make a client-embedded value confidential.

## 3. Publish privacy and listing information

Deploy the web app via **Publish web version (GitHub Pages)**. The workflow publishes `/privacy-policy.html` from `docs/privacy-policy.html`. Use the actual HTTPS public URL in Play Console and ensure the policy accurately reflects the app's current data handling and optional notification access. The web privacy page and policy alias are verified to match.

Use `www/icon-512.png` as the current app icon. Capture the current desktop/mobile/Android UI and prepare up-to-date listing text and screenshots; historical store artwork is not needed to build the app.

## 4. Build and release

The workflow checks public-source safety and stops before packaging if any Excel, Google Drive or form-history privacy regression fails. For a local source check, run `npm run verify:all` from the repository root (Node 22+). The checks use synthetic data and do not replace the device and Play Console review below.

1. Open **Actions → Release to Google Play → Run workflow**.
2. Use an appropriate testing track and draft status while validating. The workflow also supports version tags.
3. Download the signed `FinanceLedger.aab` artifact. If the publishing service account is configured, the workflow can upload it; otherwise upload the artifact manually through Play Console.
4. Ensure the generated version code exceeds any previous Play release, particularly if changing repositories. Do not change the signing identity or package ID for updates.
5. In the Play Console, complete its current testing, data safety, privacy, app content, financial features, notification access and other relevant requirements. Review actual policy and tester status at submission.
6. Test install/update, backups, offline mode, sign-in, PIN/biometric lock, notification permissions, salary, Excel validation and all tabs on supported devices. Release from draft only after the relevant checks pass.

No production AAB was built or uploaded during the source audit.
