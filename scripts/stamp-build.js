// Stamps the same source build id into web + Android. Content hash fallback for a ZIP without Git.
const fs = require('fs'), path = require('path'), cp = require('child_process'), crypto = require('crypto');
const dir = path.join(__dirname, '..', process.argv[2] || 'www');
const sh = c => { try { return cp.execSync(c, {encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim(); } catch (_) { return ''; } };
const idx = path.join(dir, 'index.html'), swf = path.join(dir, 'sw.js');
let html = fs.readFileSync(idx,'utf8');
const meta = /(<meta name="build" content=")[^"]*(">)/;
if (!meta.test(html)) { console.error('index.html has no build meta tag'); process.exit(1); }
let sw = fs.existsSync(swf) ? fs.readFileSync(swf,'utf8') : '';
const cache = /const CACHE = '[^']*'/;
if (sw && !cache.test(sw)) { console.error('sw.js has no CACHE constant'); process.exit(1); }
const count = sh('git rev-list --count HEAD'), sha = (process.env.GITHUB_SHA || sh('git rev-parse HEAD')).slice(0,7);
const fingerprint=crypto.createHash('sha256').update(html.replace(meta,'$1$2')).update(sw.replace(cache,"const CACHE = ''"));
for(const f of fs.readdirSync(dir).sort())if(!['index.html','sw.js'].includes(f)&&fs.statSync(path.join(dir,f)).isFile())fingerprint.update(f).update(fs.readFileSync(path.join(dir,f)));
const hash=fingerprint.digest('hex').slice(0,12);
const id = count && /^[0-9a-f]{7}$/i.test(sha) ? 'c'+count+'-'+sha : 'local-'+hash;
fs.writeFileSync(idx,html.replace(meta,(_,a,b)=>a+id+b));
if (sw) fs.writeFileSync(swf,sw.replace(cache,"const CACHE = 'finance-ledger-"+id+"'"));
console.log('build id '+id+' written to '+path.relative(process.cwd(),dir));
