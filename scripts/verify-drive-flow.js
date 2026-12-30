// Offline Google Drive onboarding regression checks. All account/Drive requests are mocked.
const fs=require('fs'),vm=require('vm'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','www','index.html'),'utf8');
const src=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]).find(s=>s.includes('function syncRun')).split('\ninstallWriteGuards();')[0];
const noop=()=>{};const storageMap=new Map();let blockBackup=false;const storage={getItem:k=>storageMap.get(k)??null,setItem:(k,v)=>{if(blockBackup&&k==='rfm_v1_pre_import')throw Error('test storage full');storageMap.set(k,v)},removeItem:k=>storageMap.delete(k)};
const doc={addEventListener:noop,getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],documentElement:{style:{setProperty:noop},classList:{add:noop,remove:noop,toggle:noop}},body:{addEventListener:noop,classList:{add:noop,remove:noop,toggle:noop}}};
const ctx={console:{...console,error:(e)=>console.log('Expected test error:',e.message)},document:doc,localStorage:storage,sessionStorage:storage,navigator:{},location:{protocol:'https:',href:'https://example.test/index.html'},setTimeout:noop,setInterval:noop,clearTimeout:noop,clearInterval:noop,addEventListener:noop,removeEventListener:noop,TextEncoder,TextDecoder,Blob,Response,URL,Uint8Array,DataView,atob,btoa,performance,matchMedia:()=>({matches:false,addEventListener:noop}),innerWidth:1200,crypto:require('crypto').webcrypto};ctx.window=ctx;ctx.blockBackupWrite=v=>{blockBackup=v};
vm.createContext(ctx);vm.runInContext(src,ctx);
(async()=>{
 await vm.runInContext(`(async()=>{
 const check=(v,m)=>{if(!v)throw Error(m);console.log('PASS',m);};
 let remote={id:'mock-existing',rev:7}, uploads=0, tokenCalls=0, reads=0, welcomeCount=0, tabCount=0, profileCount=0, gateHidden=false, failAbout=false, remoteReadFailure=false, dialogs=[];
 let remoteData=sampleLedger();remoteData.settings.name='Existing Ledger Owner';remoteData.settings.showSalary=false;remoteData.settings.showCashflow=true;remoteData.settings.showCards=false;
 syncToken=async()=>{tokenCalls++;return 'not-a-real-token'};
 syncRemote=async()=>{reads++;return remote};
 syncUpload=async(r,rev)=>{uploads++;return {id:'mock-upload',rev,at:new Date().toISOString()}};
 gapi=async(url)=>{if(url.includes('/about?')){if(failAbout)throw Error('about unavailable');return {json:async()=>({user:{emailAddress:'example@example.test',displayName:'Google User'}})}};if(remoteReadFailure)throw Error('network failed');return {json:async()=>({data:JSON.parse(JSON.stringify(remoteData))})}};
 sheet=(title,body,acts)=>dialogs.push({title,body,acts});
 closeSheet=()=>{};render=()=>{};toast=()=>{};gateHide=()=>{gateHidden=true};welcomeReplay=()=>{welcomeCount++};tabsAsk=()=>{tabCount++};profileAsk=()=>{profileCount++};
 clearDriveSession=()=>{};
 const reset=()=>{syncSet({on:false,linked:0,base:0,dirty:false,err:'',email:'',gname:'',rt:''});localStorage.removeItem(AUTH_KEY);authMem=null;welcomeSeenMem=false;localStorage.removeItem(WELCOME_KEY);clearImportBackup();S=seedState();save(false);ui.tab='settings';dialogs=[];uploads=0;reads=0;tokenCalls=0;welcomeCount=0;profileCount=0;tabCount=0;gateHidden=false;syncBusy=false;};
 // Existing drive sign-in, correct prompt and direct home.
 reset();await gateGoogle();
 check(gateHidden&&ui.tab==='home'&&welcomeCount===0&&authGet().profileDone===1&&authGet().skipDriveOnboarding,'existing Drive login lands directly on Dashboard with onboarding completed');
 check(dialogs.length===1&&dialogs[0].title==='Google Drive ledger found'&&dialogs[0].acts.includes('Later')&&dialogs[0].acts.includes('Import from Google Drive')&&!dialogs[0].acts.includes('Continue with App Data'),'initial prompt shows exactly the two requested actions');
 maybeAskTabs();welcomeAfterLogin();check(tabCount===0&&profileCount===0&&welcomeCount===0,'no tab, profile or welcome setup after returning sign-in');
 check(syncCfg().initialPending&&!syncCfg().linked&&uploads===0&&S.transactions.length===0&&S.settings.name==='','no upload or local name edits before choice');
 // Later: user dismisses prompt, makes local changes, background sync does not even request a token.
 const beforeReads=reads;const beforeTokens=tokenCalls;S.settings.name='Local Draft';save();
 check(syncCfg().dirty&&syncCfg().initialPending,'local edits remain marked unsynced while initial decision pending');
 await syncRun();check(uploads===0&&reads===beforeReads&&tokenCalls===beforeTokens,'Later blocks background sync including reconnect');
 authMem=null;welcomeSeenMem=false;maybeAskTabs();welcomeAfterLogin();await syncRun();
 check(authGet().skipDriveOnboarding&&syncCfg().initialPending&&uploads===0&&welcomeCount===0&&tabCount===0,'persisted state suppresses setup and background sync after memory reset');
 await syncRun({interactive:true,force:'local'});check(uploads===0&&syncCfg().initialPending&&dialogs.at(-1).title==='Google Drive ledger found','stale force-local action cannot overwrite existing remote');
 // Remote disappears after Later. Do not create or upload a local replacement, even on explicit import.
 remote=null;await syncRun({interactive:true});check(uploads===0&&syncCfg().initialPending&&!!syncCfg().err,'missing deferred remote cannot cause automatic upload');
 await syncRun({interactive:true,force:'remote'});check(uploads===0&&S.settings.name==='Local Draft','explicit remote import cannot turn into upload');
 // Import returns saved ledger and preserves local data recovery.
 remote={id:'mock-existing',rev:7};remoteReadFailure=true;
 await syncRun({interactive:true,force:'remote'});check(syncCfg().initialPending&&!syncCfg().linked&&S.settings.name==='Local Draft','failed remote download retains local ledger and pending choice');
 remoteReadFailure=false;
 const savedRemoteData=remoteData;remoteData={settings:{},categories:[]};
 await syncRun({interactive:true,force:'remote'});
 check(syncCfg().initialPending&&S.settings.name==='Local Draft','malformed Drive payload cannot replace local ledger');
 remoteData=savedRemoteData;blockBackupWrite(true);
 await syncRun({interactive:true,force:'remote'});
 check(syncCfg().initialPending&&S.settings.name==='Local Draft','backup write failure prevents first import');
 blockBackupWrite(false);await syncRun({interactive:true,force:'remote'});
 check(uploads===0&&syncCfg().linked===1&&!syncCfg().initialPending&&!syncCfg().dirty&&syncCfg().base===7,'explicit successful download links remote without upload');
 check(S.settings.name==='Existing Ledger Owner'&&S.transactions.length===5&&S.settings.showSalary===false,'saved ledger profile, transactions and optional tabs restored');
 check(importBackupGet()?.data.settings.name==='Local Draft','explicit first import captures pre-import recovery JSON');
 check(!needsTabsAsk()&&authGet().profileDone&&welcomeCount===0,'remote preferences intact with no onboarding');
 // Next true sync conflict retains an intentional choice of which copy to keep.
 remote={id:'mock-existing',rev:8};syncSet({dirty:true});await syncRun({interactive:true});
 check(dialogs.at(-1).title==='Which data should win?'&&dialogs.at(-1).acts.includes('Continue with App Data')&&uploads===0,'later linked-device conflicts preserve three-way resolution');
 await syncRun({interactive:true,force:'local'});check(uploads===1&&syncCfg().base===9,'deliberate local choice on linked device still works');
 // Brand new account has normal onboarding.
 reset();remote=null;await gateGoogle();check(uploads===1&&syncCfg().linked===1&&!syncCfg().initialPending,'new Drive account creates ledger normally');
 check(welcomeCount===1&&authGet().profileDone===0&&!authGet().skipDriveOnboarding&&dialogs.length===0,'new Drive user retains normal welcome');
 // Guest flow retains onboarding.
 reset();gateGuest();check(authGet().mode==='guest'&&welcomeCount===1&&!authGet().skipDriveOnboarding,'guest sign-in retains welcome');
 // Existing remote is verified even without optional email metadata.
 reset();remote={id:'mock-existing',rev:7};failAbout=true;await gateGoogle();
 check(gateHidden&&authGet().mode==='google'&&authGet().profileDone===1&&syncCfg().initialPending&&uploads===0,'About endpoint unavailable still permits returning flow');
 failAbout=false;
 // Settings sign-in does not auto-overwrite and avoids setup.
 reset();authSet({mode:'guest',profileDone:0});await syncTurnOn();
 check(dialogs.at(-1).title==='Google Drive ledger found'&&authGet().skipDriveOnboarding&&uploads===0,'first Settings connection uses same two-action safety prompt');
 console.log('All targeted Google Drive flow checks completed');
 })()`,ctx);
})().catch(e=>{console.error(e);process.exitCode=1;});
