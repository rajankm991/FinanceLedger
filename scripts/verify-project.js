// Fast source/preflight checks; actual Android build + device tests are separate.
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert');
const root=path.join(__dirname,'..'),www=path.join(root,'www');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const html=read('www/index.html'),manifest=JSON.parse(read('www/manifest.json')),config=JSON.parse(read('capacitor.config.json')),pkg=JSON.parse(read('package.json'));
assert(config.webDir==='www' && /^[a-zA-Z][\w]*(?:\.[a-zA-Z][\w]*)+$/.test(config.appId),'Capacitor configuration');
assert(manifest.start_url==='./index.html'&&manifest.scope==='./','PWA start/scope');
for(const m of html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)){if(!m[0].includes('application/json'))new vm.Script(m[1]);}
for(const f of fs.readdirSync(path.join(root,'scripts')).filter(f=>f.endsWith('.js')))new vm.Script(read('scripts/'+f),{filename:f});
new vm.Script(read('www/sw.js'),{filename:'sw.js'});
assert(/\.ov-track i\{[^}]*linear-gradient\(90deg,[^)]*\)/.test(html),'Missing expense ratio gradient');
assert(!/LanguageModel\.|LedgerAIPlugin|aiPanel|aiSwitch/.test(html+read('resources/android/java/MainActivity.java')),'Unexpected model integration');
assert(!read('scripts/apply-notif.js').includes('com.google.mlkit:genai-prompt'),'Unexpected native model dependency');
for(const action of ['exportXlsx','exportJSON'])assert(html.includes('class="loadbtn light clear-action" onclick="'+action+'()"'),'Transparent export action '+action);
assert(html.includes('button.loadbtn.clear-action{background:transparent!important')&&html.includes('.budget-summary-row .budget-remaining{background:transparent!important'),'Transparent settings styles');
const interactions=html.split('<style id="ledger-interactions">')[1].split('</style>')[0];
const standalone=':is(select,textarea,input,[role=combobox]):not(.field *)';
assert(interactions.split(standalone).length===3,'Standalone hover and focus must exclude wrapped controls');
assert(interactions.includes('.field:focus-within{')&&interactions.includes(':hover:not(:focus-within)')&&interactions.includes('border-radius:0!important;outline:none!important;box-shadow:none!important'),'Single outer field indicator');
console.log('PASS labelled fields exclude standalone hover and focus rings');
const build=html.match(/<meta name="build" content="([^"]+)">/)?.[1];
assert(build&&read('www/sw.js').includes("const CACHE = 'finance-ledger-"+build+"'"),'Build/cache stamp mismatch: run node scripts/stamp-build.js www');
for(const icon of manifest.icons){
 const file=path.resolve(www,icon.src);assert(file.startsWith(www+path.sep),'Icon path');
 const buf=fs.readFileSync(file);assert(buf.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])),'Icon is not a PNG');
 const [w,h]=icon.sizes.split('x').map(Number);
 assert(buf.readUInt32BE(16)===w&&buf.readUInt32BE(20)===h,'Icon size mismatch: '+icon.src);
}
assert(read('www/privacy.html')===read('docs/privacy-policy.html'),'Privacy pages inconsistent');
for(const name of ['@capacitor/core','@capacitor/android','@capacitor/app','@capacitor/filesystem','@capacitor/share'])assert(pkg.dependencies[name],'Missing dependency: '+name);
for(const name of ['BioLockPlugin','MainActivity','NotifInboxPlugin','NotifListener','NotifStore'])assert(read('resources/android/java/'+name+'.java').includes('package __APP_ID__;'),'Native source package template: '+name);
assert(read('resources/android/res/xml/finance_data_extraction_rules.xml').includes('<device-transfer>'),'Missing storage backup exclusions');
const activity=read('resources/android/java/MainActivity.java');
assert(activity.includes('getBridge().getWebView()')&&activity.includes('IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS')&&activity.includes('setSaveFormData(false)'), 'Missing native form-history privacy guard');
for(const script of ['verify-excel.js','verify-drive-flow.js','verify-form-privacy.js'])assert(fs.existsSync(path.join(root,'scripts',script)), 'Missing regression suite: '+script);
if(process.argv.includes('--public-source')){
 assert(!fs.existsSync(path.join(root,'resources/debug.keystore')),'Do not commit the debug signing key. Use GitHub Secrets.');
 assert(/\bdeviceClientSecret\s*:\s*''/.test(html),'Android OAuth credential must be empty in repository source.');
}
console.log('PASS: HTML/JS syntax, build cache, manifest/icons, privacy parity, Capacitor app id/plugins and native source files.');
