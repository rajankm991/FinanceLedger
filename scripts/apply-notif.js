// Adds the notification-capture code to the generated Android project (run after `npx cap add android`).
// Copies the Java files, replaces MainActivity so it registers the plugin, and declares the listener service.
const fs = require('fs'), path = require('path');
// NOTIF_CAPTURE=0 builds the "Lite" app: no notification listener at all. Google Play Protect blocks sideloaded apps
// that declare one ("App blocked to protect your device"), so the Lite APK is the one that installs from a download.
const lite = process.env.NOTIF_CAPTURE === '0';
const root = path.join(__dirname, '..');
const appId = JSON.parse(fs.readFileSync(path.join(root, 'capacitor.config.json'), 'utf8')).appId;
if(!/^[a-zA-Z][\w]*(?:\.[a-zA-Z][\w]*)+$/.test(appId)) { console.error('Invalid Android appId'); process.exit(1); }
const main = path.join(root, 'android', 'app', 'src', 'main');
if (!fs.existsSync(main)) { console.error('android/ project not found - run "npx cap add android" first'); process.exit(1); }

const dest = path.join(main, 'java', ...appId.split('.'));
fs.mkdirSync(dest, { recursive: true });
// Clean up the previous generated project on an in-place Android rebuild.
const gradleFile=path.join(root,'android','app','build.gradle');
if(fs.existsSync(gradleFile)){
  const before=fs.readFileSync(gradleFile,'utf8');
  const after=before.replace(/^\/\/ BEGIN LEDGER_AI\r?\n[\s\S]*?^\/\/ END LEDGER_AI\r?\n?/gm,'');
  if(after!==before)fs.writeFileSync(gradleFile,after);
}
fs.rmSync(path.join(dest,'LedgerAIPlugin.java'),{force:true});
const src = path.join(root, 'resources', 'android', 'java');
for (const f of fs.readdirSync(src)) {
  if(f==='LedgerAIPlugin.java')continue; // A previous ZIP may have been unpacked in place.
  if (lite && f.startsWith('Notif')) { fs.rmSync(path.join(dest,f),{force:true}); continue; }
  let code = fs.readFileSync(path.join(src, f), 'utf8').replace(/__APP_ID__/g, appId);
  if (lite && f === 'MainActivity.java') code = code.replace(/^.*registerPlugin\(NotifInboxPlugin.class\).*$/m, '');
  fs.writeFileSync(path.join(dest, f), code);
}

const mf = path.join(main, 'AndroidManifest.xml');
let xml = fs.readFileSync(mf, 'utf8');
// The same generated project can be rebuilt in either variant. Remove stale listener markup first in Lite.
if (lite) xml=xml.replace(/<service\b[^>]*android:name=["']\.NotifListener["'][^>]*>[\s\S]*?<\/service>\s*/g,'');
// Ledger, native alert queue and local tokens are sensitive. Use the app's explicit JSON/Drive backup instead.
if(!/<application\b/.test(xml)) { console.error('AndroidManifest.xml has no application'); process.exit(1); }
xml=xml.replace(/<application\b[^>]*>/,tag=>{
  tag=tag.replace(/\s+android:(?:allowBackup|fullBackupContent|dataExtractionRules)=["'][^"']*["']/g,'');
  return tag.slice(0,-1)+' android:allowBackup="false" android:fullBackupContent="false" android:dataExtractionRules="@xml/finance_data_extraction_rules">';
});
const xmlRes=path.join(main,'res','xml');fs.mkdirSync(xmlRes,{recursive:true});
fs.copyFileSync(path.join(root,'resources','android','res','xml','finance_data_extraction_rules.xml'),path.join(xmlRes,'finance_data_extraction_rules.xml'));
if (!xml.includes('android.permission.USE_BIOMETRIC')) xml = xml.replace('</manifest>', '<uses-permission android:name="android.permission.USE_BIOMETRIC" />\n</manifest>');
if (!lite && !xml.includes('.NotifListener')) {
  const svc = `
        <service
            android:name=".NotifListener"
            android:label="Finance Ledger"
            android:exported="true"
            android:permission="android.permission.BIND_NOTIFICATION_LISTENER_SERVICE">
            <intent-filter>
                <action android:name="android.service.notification.NotificationListenerService" />
            </intent-filter>
        </service>
    </application>`;
  if (!xml.includes('</application>')) { console.error('AndroidManifest.xml has no </application>'); process.exit(1); }
  xml = xml.replace('</application>', svc);
}
fs.writeFileSync(mf, xml);
console.log('Biometric lock added; notification capture: ' + !lite);
