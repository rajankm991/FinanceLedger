// Offline checks for app-generated Excel models and importer. No actual ledger, artifacts or network.
const fs=require('fs'),vm=require('vm'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','www','index.html'),'utf8');
const src=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]).find(s=>s.includes('function buildXlsx')).split('\ninstallWriteGuards();')[0];
const noop=()=>{},storage={getItem:()=>null,setItem:noop,removeItem:noop};
const doc={addEventListener:noop,getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],documentElement:{style:{setProperty:noop},classList:{add:noop,remove:noop,toggle:noop}},body:{addEventListener:noop,classList:{add:noop,remove:noop,toggle:noop}}};
const ctx={console,document:doc,localStorage:storage,sessionStorage:storage,navigator:{},location:{protocol:'file:',href:'file:///index.html'},setTimeout:noop,setInterval:noop,clearTimeout:noop,clearInterval:noop,addEventListener:noop,removeEventListener:noop,TextEncoder,TextDecoder,Blob,Response,URL,Uint8Array,DataView,atob,btoa,performance,matchMedia:()=>({matches:false,addEventListener:noop}),innerWidth:1200,crypto:require('crypto').webcrypto};ctx.window=ctx;
vm.createContext(ctx);vm.runInContext(src,ctx);
vm.runInContext(String.raw`
(() => {
 const check=(v,m)=>{if(!v)throw Error(m);console.log('PASS',m);};
 S=sampleLedger();ui.year=2026;ui.month=1;DXF=[];
 const sb=new StyleBook(),dash=xDash(sb),sheet=xTx(sb,true),settings=xSet(sb);
 const cell=(sh,r,c)=>sh.cells.get(r*1000+c)?.v;
 const [month,cat,annual]=dash.charts.map(c=>xChart(c.spec));
 check(month.includes('barDir val="col"')&&month.includes('<c:lineChart>')&&annual.includes('barDir val="col"')&&annual.includes('<c:lineChart>'),'monthly and annual bars + balance lines retained');
 check(cat.includes('barDir val="bar"')&&cat.includes('axPos val="l"')&&cat.includes('axPos val="b"')&&cat.includes('orientation val="maxMin"'),'category chart horizontal with reversed category order');
 const dv=sheet.valid.find(x=>x.ref==='J7:J'+XR);
 check(dv?.f.includes('$W$2:$W$2')&&dv.warn&&cell(sheet,2,23)==='Rahul','existing Person dropdown is same-sheet list and allows custom names');
 check(sheet.filter==='B6:U'+XR&&sheet.valid.some(x=>x.ref==='U7:U'+XR&&x.list==='Keep,Delete')&&sheet.editRanges.some(([r1,r2,c1,c2])=>r1===7&&r2===XR&&c1===21&&c2===21),'Row action filter, validation and editable range');
 check(cell(sheet,7,22).f.includes('$U7="Delete"')&&cell(sheet,7,12).f.includes('$U$7:$U7<>"Delete"'),'active dates and person order exclude deleted rows');
 check(cell(sheet,4,2).f.includes('Transactions!$U$7:$U$20000,"<>Delete"'),'transaction totals exclude deleted rows');
 check(cell(dash,80,3).f.includes('Transactions!$V$7:$V$20000')&&cell(dash,80,3).f.includes('Transactions!$U$7:$U$20000'),'dashboard reports exclude deleted rows and dates');
 // Import the generated worksheet model using the same grid shape as xReadBook.
 // This exercises the importer, not the external Excel calculation engine or OOXML reader.
 const grid=sh=>{
   const g=new Map();g.formulas=new Set();g.errors=new Set();
   for(const {r,c,v} of sh.cells.values()){
     const f=v!==null&&typeof v==='object'&&'f' in v, val=f?v.v:v;
     if(f)g.formulas.add(r+':'+c);
     if(val===null||val===undefined||val==='')continue;
     if(!g.has(r))g.set(r,{});g.get(r)[c]=val;
   }
   return g;
 };
 const tx=grid(sheet),book={transactions:tx,settings:grid(settings)};
 let r=xParse(book);
 check(!r.skipped&&r.out.transactions.length===5,'five sample transactions import without errors');
 tx.get(7)[21]='Delete';tx.get(10)[21]='Delete';
 r=xParse(book);check(!r.skipped&&r.out.transactions.length===3&&r.out.transactions.filter(t=>t.type==='Cashflow').length===1,'marked income and Cashflow excluded');
 check(r.info.some(m=>m.includes('2 row(s) marked Delete')),'deletion count in preview');
 tx.get(7)[21]='Keep';delete tx.get(10)[21];r=xParse(book);
 check(!r.skipped&&r.out.transactions.length===5,'Keep and blank restore rows');
 tx.get(7)[21]='bad';r=xParse(book);check(r.skipped&&r.issues.some(t=>t.includes('invalid Row action')),'invalid Row action rejected');delete tx.get(7)[21];
 const date=tx.get(7)[2];tx.set(12,{2:date,3:'Description of payment',4:'Cashflow',5:'Cashflow',8:500,9:'Given',10:'Description of payment'});tx.formulas.delete('12:9');tx.formulas.add('12:10');
 r=xParse(book);check(r.skipped&&r.issues.some(t=>t.includes('Pick or enter a person')),'arbitrary Description not inferred from stale Person cache');
 tx.get(12)[10]='Rahul';tx.formulas.delete('12:10');r=xParse(book);check(!r.skipped&&r.out.transactions.find(t=>t.amount===500)?.name==='Rahul','selected existing Person imports');
 tx.get(12)[3]='Received Ram';tx.formulas.add('12:9');tx.formulas.add('12:10');r=xParse(book);check(!r.skipped&&r.out.transactions.some(t=>t.name==='Ram'&&t.cf==='Received'&&t.amount===-500),'short shortcut retained');
 tx.get(12)[3]='Given to New Person';r=xParse(book);check(!r.skipped&&r.out.transactions.some(t=>t.name==='New Person'&&t.cf==='Given'&&t.amount===500),'full shortcut retained');
 delete tx.get(12)[2];tx.get(12)[21]='Delete';r=xParse(book);check(!r.skipped&&r.out.transactions.length===5,'invalid marked row skipped safely');
 tx.get(1)[20]=X_CF_DESC_V1;delete tx.get(1)[22];tx.get(12)[2]=date;tx.get(12)[3]='New Person';tx.formulas.delete('12:9');tx.get(12)[9]='Given';
 r=xParse(book);check(!r.skipped&&r.out.transactions.some(t=>t.name==='New Person'),'legacy V1 bare name retained');
 console.log('All Excel model/import checks completed');
})()
`,ctx);
