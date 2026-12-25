// Build-time OAuth configuration helper used by the GitHub workflows.
// Google web OAuth client IDs are public identifiers, not passwords. This helper can
// insert the configured values into www/index.html, but anyone with a deployed web
// page or APK can inspect values embedded in it. GitHub Secrets only protect values
// BEFORE the build; never treat injecting an OAuth client secret as secure storage.
// Configure values in the shell only if you understand their exposure. A production
// Android OAuth redesign should use a supported native flow and secure token storage.
const fs = require('fs');
const file = 'www/index.html';
const wanted = {
  webClientId: process.env.GOOGLE_WEB_CLIENT_ID,
  deviceClientId: process.env.GOOGLE_DEVICE_CLIENT_ID,
  deviceClientSecret: process.env.GOOGLE_DEVICE_CLIENT_SECRET,
};
const given = Object.entries(wanted).filter(([, v]) => v && v.trim());
if (!given.length) { console.log('inject-google: no GOOGLE_* environment values set, keeping the values written in index.html'); process.exit(0); }

let html = fs.readFileSync(file, 'utf8');
for (const [key, raw] of given) {
  const value = raw.trim();
  if (!/^[A-Za-z0-9._~-]+$/.test(value)) { console.error('inject-google: the value for ' + key + ' has characters that are not allowed (use only letters, digits . _ ~ -)'); process.exit(1); }
  const re = new RegExp("(\\b" + key + "\\s*:\\s*)'[^']*'");
  if (!re.test(html)) { console.error('inject-google: could not find ' + key + ' in ' + file); process.exit(1); }
  html = html.replace(re, (m, head) => head + "'" + value + "'");
}
fs.writeFileSync(file, html);
console.log('inject-google: replaced ' + given.length + ' value(s) from the build environment (' + given.map(([k]) => k).join(', ') + ')');
