// Prepare the generated local Android project; safe to run again when switching Lite/Full.
const fs = require('fs'), path = require('path'), cp = require('child_process'), os = require('os');
const root = path.join(__dirname,'..');
const run = (cmd,args) => { const r=cp.spawnSync(cmd,args,{cwd:root,stdio:'inherit',shell:process.platform==='win32'}); if(r.status!==0)process.exit(r.status||1); };
const npm = process.platform==='win32'?'npx.cmd':'npx';
run(process.execPath,[path.join(__dirname,'stamp-build.js'),'www']);
run(process.execPath,[path.join(__dirname,'verify-project.js')]);
// Stop local APK/AAB packaging if any ledger regression fails.
for(const test of ['verify-excel.js','verify-drive-flow.js','verify-form-privacy.js'])run(process.execPath,[path.join(__dirname,test)]);
if(!fs.existsSync(path.join(root,'android','app','src','main','AndroidManifest.xml')))run(npm,['cap','add','android']);
run(process.execPath,[path.join(__dirname,'apply-icons.js')]);
run(process.execPath,[path.join(__dirname,'apply-notif.js')]);
if(process.argv[2]==='debug'){
  const dstDir=path.join(os.homedir(),'.android'),dst=path.join(dstDir,'debug.keystore');
  const src=process.env.FINANCE_DEBUG_KEYSTORE_PATH;
  fs.mkdirSync(dstDir,{recursive:true});
  if(src){
    if(!fs.existsSync(src))throw new Error('FINANCE_DEBUG_KEYSTORE_PATH does not exist');
    if(!fs.existsSync(dst)){fs.copyFileSync(src,dst);fs.chmodSync(dst,0o600);}
    else if(!fs.readFileSync(dst).equals(fs.readFileSync(src)))throw new Error('Local debug key differs from supplied key. Back up JSON and configure the matching key yourself.');
  } else if(!fs.existsSync(dst))console.warn('No local debug key: Gradle will generate a new one. It cannot update an APK signed by a different key.');
  else console.warn('Using the existing local debug key. Verify that it matches your installed APK before updating.');
}
run(npm,['cap','sync','android']);
