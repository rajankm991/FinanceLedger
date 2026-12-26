const path=require('path'),cp=require('child_process'),fs=require('fs');
const task=process.argv[2]; if(!['assembleDebug','bundleRelease'].includes(task))process.exit(1);
const win=process.platform==='win32';
if(!win)fs.chmodSync(path.join(__dirname,'..','android','gradlew'),0o755);
const r=cp.spawnSync(win?'gradlew.bat':'./gradlew',[task],{cwd:path.join(__dirname,'..','android'),stdio:'inherit',shell:win});
process.exit(Number.isInteger(r.status) ? r.status : 1);
