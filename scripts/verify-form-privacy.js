// Offline form privacy regression checks. No browser profile, accounts or real ledger data used.
const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert');
const html=fs.readFileSync(path.join(__dirname,'..','www','index.html'),'utf8');
const src=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]).find(s=>s.includes('function syncRun')).split('\ninstallWriteGuards();')[0];
const fields=[...html.matchAll(/<(input|textarea)\b[^>]*>/g)].map(m=>m[0]).filter(t=>! /\btype="(?:file|checkbox|radio|range|button|submit|hidden)"/.test(t));
assert(fields.length>=50);
for(const tag of fields){assert(tag.includes('autocomplete="off"'),tag.slice(0,100));assert(tag.includes('name="${privateInputName()}"'),tag.slice(0,100));}
console.log('PASS',fields.length,'editable input templates disable browser autocomplete and use non-reused names');
assert(!/<select[^>]*privateInputName/.test(html),'Native select controls must be unchanged');
console.log('PASS native select controls unaffected');
const noop=()=>{},data=new Map(),nodes=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k),key:i=>[...data.keys()][i]??null,get length(){return data.size;}};
const doc={addEventListener:noop,getElementById:id=>nodes.get(id)||null,querySelector:()=>null,querySelectorAll:()=>[],documentElement:{style:{setProperty:noop},classList:{add:noop,remove:noop,toggle:noop}},body:{addEventListener:noop,classList:{add:noop,remove:noop,toggle:noop}}};
const ctx={console,document:doc,localStorage:storage,sessionStorage:storage,navigator:{},location:{protocol:'https:',href:'https://example.test/index.html'},setTimeout:noop,setInterval:noop,clearTimeout:noop,clearInterval:noop,addEventListener:noop,removeEventListener:noop,TextEncoder,TextDecoder,Blob,Response,URL,Uint8Array,DataView,atob,btoa,performance,matchMedia:()=>({matches:false,addEventListener:noop}),innerWidth:1200,crypto:require('crypto').webcrypto,confirm:()=>true,nodes};ctx.window=ctx;
vm.createContext(ctx);vm.runInContext(src,ctx);
(async()=>{await vm.runInContext(`(async()=>{
 const check=(v,m)=>{if(!v)throw Error(m);console.log('PASS',m);};
 let body='',gateCount=0;
 sheet=(title,html,acts)=>{body=html};
 closeSheet=()=>{};render=()=>{};toast=()=>{};gateShow=()=>{gateCount++};gateHide=()=>{};welcomeReplay=()=>{};
 refreshCats=()=>{};cfToggle=()=>{};clearDriveSession=()=>{};pauseNativeCapture=async()=>true;updateAmountPreview=()=>{};
 const markupField=(id)=>[...body.matchAll(/<input\\b[^>]*>/g)].map(m=>m[0]).find(t=>t.includes('id="'+id+'"'));
 authSet({mode:'guest',profileDone:1});localStorage.setItem('rfm_tx_group_date','1');
 {
  S=sampleLedger();
  const old='Food & Dining',name="Meals & Snacks",month=today().slice(0,7);
  const c=S.categories.find(x=>x.name===old);
  Object.assign(c,{budget:4000,monthly:true,monthlyDay:1,monthlyLast:month});
  S.pending=[{category:old,app:'Monthly',merchant:old,rec:old+'|'+month,type:'Expense'},{category:old,merchant:old,type:'Expense'}];
  const original=S.transactions[1].description,net=agg(S.transactions).net;
  catForm(old);
  check(!markupField('c_name').includes('disabled')&&markupField('c_name').includes('Food &amp; Dining'),'Settings category name is editable');
  const fields={c_name:old,c_kind:'Expense',c_bud:'4000',c_day:'1',c_mon:''};
  for(const [id,value] of Object.entries(fields))nodes.set(id,{value,checked:id==='c_mon'});
  for(const invalid of ['  ','  oThEr ','cashFLOW','__edit']){
    $('c_name').value=invalid;saveCat(old);
    check(c.name===old&&S.transactions[1].category===old&&S.pending[0].category===old,'reject invalid rename '+invalid);
  }
  ui.f.cat=old;desktopNav.views.set(99,{state:{f:{cat:old}}});
  const option={value:old,textContent:old},select={options:[option],dataset:{previous:old}};
  sheetDrafts.set('tx:0',{node:{querySelectorAll:sel=>sel.includes('#f_cat')?[select]:[],querySelector:()=>null}});
  $('c_name').value=' '+name+' ';saveCat(old);
  check(option.value===name&&option.textContent===name&&select.dataset.previous===name,'parked transaction dropdown follows renamed category');
  sheetDrafts.delete('tx:0');
  check(c.name===name&&S.transactions[1].category===name&&S.pending.every(p=>p.category===name),'Settings rename updates category, transactions and Inbox');
  check(c.budget===4000&&c.monthly&&c.monthlyDay===1&&c.monthlyLast===month&&S.pending[0].rec===name+'|'+month&&S.pending[0].merchant===name,'budget, repeat date and monthly identity retained');
  check(S.pending[1].merchant===old&&S.transactions[1].description===original&&agg(S.transactions).net===net&&S.transactions[3].category===CF_NAME,'merchant text, notes, totals and Cashflow unaffected');
  check(ui.f.cat===name&&desktopNav.views.get(99).state.f.cat===name,'current and desktop Back filters follow category rename');
  check(JSON.parse(localStorage.getItem(KEY)).transactions[1].category===name,'rename persisted');
  c.monthlyLast='';check(recurSweep()===0&&S.pending.length===2,'no duplicate recurring Inbox item after rename');
  nodes.set('cat_manage_name',{value:name.toUpperCase()});nodes.set('cat_manage_kind',{value:'Expense'});
  ui.customReturn={form:{type:'Expense',category:name}};catQuickEdit(name);
  check(c.name===name.toUpperCase()&&ui.customReturn.form.category===c.name&&S.pending[0].rec===c.name+'|'+month,'transaction editor accepts case-only rename and refreshes draft');
  $('cat_manage_name').value='Other';catQuickEdit(c.name);
  check(c.name===name.toUpperCase(),'transaction editor blocks duplicate names');
  S.categories=[{name:'Salary',kind:'Income',budget:0}];S.salary=[{...SAL_BLANK,ym:ymPrev(),basic:12345}];
  S.settings.salaryToTxn=true;S.salTxnFrom=ymPrev();S.salTxnDone=[];
  $('c_name').value='Paycheck';$('c_kind').value='Income';saveCat('Salary');
  check(S.transactions.some(t=>t.salYm===ymPrev()&&t.category==='Paycheck')&&!S.categories.some(c=>c.name==='Salary'),'automatic salary entries use renamed income category');
  for(const id of [...Object.keys(fields),'cat_manage_name','cat_manage_kind'])nodes.delete(id);
  ui.customReturn=null;ui.f.cat='';desktopNav.views.clear();
 }
 S=sampleLedger();S.settings.name='Previous guest';S.customLists={people:['Private Person'],payments:['Private Payment']};S.categories.push({name:'Private Category',kind:'Expense',budget:0});save(false);
 txForm(0);const a=markupField('f_amt'),firstName=a.match(/name="([^"]+)"/)[1]; 
 check(a.includes('autocomplete="off"')&&a.includes('type="text"')&&a.includes('value=""'),'new amount field empty and remains text calculator input');
 check(markupField('f_desc').includes('autocomplete="off"')&&markupField('f_notes').includes('autocomplete="off"'),'description and notes protected explicitly');
 check(body.includes('Private Person')&&body.includes('Private Payment'),'in-session app-managed dropdowns still show saved people and payment modes');
 const paymentMarkup=()=>body.match(/<select id="f_pay"[\\s\\S]*?<\\/select>/)?.[0]||'';
 check(paymentMarkup().includes('value="UPI" selected'),'new manual transaction defaults to UPI even with a custom payment list');
 txForm(0,'Cashflow');check(paymentMarkup().includes('value="UPI" selected'),'new Cashflow defaults to UPI');
 const originalPayment=S.transactions[0].payment;
 txForm(S.transactions[0].id);check(paymentMarkup().includes('value="'+originalPayment+'" selected'),'editing an existing transaction retains payment mode');
 S.transactions[0].payment='';txForm(S.transactions[0].id);
 check(paymentMarkup().includes('value="" selected'),'editing intentionally blank payment preserves it');S.transactions[0].payment=originalPayment;
 
 check(parseAmountExpression('120+80')===200,'amount arithmetic retained');
 txForm(0);check(markupField('f_amt').match(/name="([^"]+)"/)[1]!==firstName,'new forms never reuse form-history name');
 // Simulate previous session details, draft, export buffer and recovery data.
 ui.f.q='Private Search';ui.f.cat='Private Category';ui.f.person='Private Person';ui.f.through='2026-01-01';ui.cf.name='Private Person';ui.cc.q='Private Card';ui.pick.tx={1:true};ui.sel={secret:true};ui.customReturn={form:{amount:'10000'}};ui.ccMsgNewIds=[1];
 sheetDrafts.set('tx:0',{node:{}});LAST_FILES=[{name:'private-export',data:'private'}];makeImportBackup();localStorage.setItem(KEY+'_damaged_test','private');
 const oldEpoch=fieldEpoch;await logoutDo();
 check(gateCount===1&&!authGet()&&S.transactions.length===0&&S.settings.name===''&&!S.customLists,'logout actually clears ledger/profile and custom lists');
 check(!ui.f.q&&!ui.f.cat&&!ui.f.person&&!ui.f.through&&!ui.cf.name&&!ui.cc.q&&!Object.keys(ui.pick.tx).length&&!ui.sel&&!ui.customReturn&&!ui.ccMsgNewIds.length,'logout clears prior search, person, filters, row IDs and draft context');
 check(sheetDrafts.size===0&&!importBackupGet()&&!localStorage.getItem(KEY+'_damaged_test')&&!LAST_FILES.length,'logout clears parked drafts, recovery, damaged backup and export buffer');
 check(fieldEpoch!==oldEpoch&&ui.txGroupDate===true,'logout rotates form-history namespace while keeping saved presentation preference');
 gateGuest();txForm(0);check(ui.tab==='home'&&!body.includes('Private Person')&&!body.includes('Private Payment')&&markupField('f_amt').includes('value=""')&&markupField('f_amt').match(/name="([^"]+)"/)[1]!==firstName,'new guest form contains no previous values or custom options');
 check(customLists().payments.includes('UPI')&&customLists().people.length===0&&catNames('Expense').includes('Food & Dining'),'default payment and category choices remain');
 // Clear Everything resets session UI and changes input identity, but preserves current mode and stays in Settings.
 S=sampleLedger();save(false);ui.f.q='Previous search';ui.cf.name='Rahul';ui.customReturn={private:true};ui.tab='settings';
 nodes.set('r_conf',{value:'DELETE'});const clearEpoch=fieldEpoch;resetGo();nodes.delete('r_conf');
 check(S.transactions.length===0&&authGet().mode==='guest'&&ui.tab==='settings'&&!ui.f.q&&!ui.cf.name&&!ui.customReturn&&fieldEpoch!==clearEpoch,'Clear everything wipes data and transient form state without logging out');
 console.log('All form privacy checks completed');
 })()`,ctx)})().catch(e=>{console.error(e);process.exitCode=1});
