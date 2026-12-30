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
 S=sampleLedger();S.transactions[0].payment='';ui.year=2026;ui.month=1;DXF=[];
 const sb=new StyleBook(),dash=xDash(sb),sheet=xTx(sb,true),settings=xSet(sb);
 const cell=(sh,r,c)=>sh.cells.get(r*1000+c)?.v;
 const [month,cat,annual]=dash.charts.map(c=>xChart(c.spec));
 check(month.includes('barDir val="col"')&&month.includes('<c:lineChart>')&&annual.includes('barDir val="col"')&&annual.includes('<c:lineChart>'),'monthly and annual bars + balance lines retained');
 check(cat.includes('barDir val="bar"')&&cat.includes('axPos val="l"')&&cat.includes('axPos val="b"')&&cat.includes('orientation val="maxMin"'),'category chart horizontal with reversed category order');
 const dv=sheet.valid.find(x=>x.ref==='J7:J'+XR);
 check(dv?.f.includes('$W$2:$W$2')&&dv.warn&&cell(sheet,2,23)==='Rahul','existing Person dropdown is same-sheet list and allows custom names');
 const actionDV=sheet.valid.find(x=>x.ref==='U7:U'+XR);
 check(sheet.filter==='B6:U'+XR&&actionDV?.list==='No,Yes'&&cell(sheet,6,21)==='Delete'&&!actionDV.strict&&cell(sheet,7,21)==='No'&&cell(sheet,12,21)==='No'&&cell(sheet,XR,21)==='No'&&sheet.editRanges.some(([r1,r2,c1,c2])=>r1===7&&r2===XR&&c1===21&&c2===21),'Delete column defaults No, offers No and Yes, and is editable/filterable');
 check(cell(sheet,7,6)===''&&cell(sheet,9,6)==='Net Banking'&&cell(sheet,12,6)==='UPI'&&cell(sheet,XR,6)==='UPI'&&cell(sheet,2,22)===X_TX_DEFAULTS_V1,'Excel preserves saved blank and Net Banking, pre-fills UPI on new rows and marks defaults');
 const deletion=sheet.cfs[0],delStyle=DXF[deletion.dxf].o;
 check(deletion.ref==='B7:K'+XR+' U7:U'+XR&&deletion.formula==='$U7="Yes"'&&delStyle.strike===true&&dxfXml(delStyle).includes('<strike/>'),'native strikethrough covers all visible transaction cells on Yes');
 check(sheet.cfs.slice(1).every(c=>c.formula.startsWith('AND($U7<>"Yes",')),'other conditional formats remain inactive on deleted rows');
 check(!DXF.some((d,i)=>i!==deletion.dxf&&d.o.strike),'no unrelated style uses strikethrough');
 const requiredIndex=DXF.findIndex(d=>d.o.fill==='8B1E2D'&&d.o.color==='FFFFFF'&&d.o.b===1);
 const requiredRules=sheet.cfs.filter(c=>c.dxf===requiredIndex);
 const requiredFields=['B','C','D','E','H','I','J'];
 check(requiredIndex>=0&&requiredFields.every(c=>requiredRules.some(r=>r.ref===c+'7:'+c+XR&&r.formula.includes('COUNTA($B7:$C7,$E7,$G7:$H7,$K7)>0'))),'dark-red required-field warnings cover all applicable mandatory fields on started rows');
 check(requiredRules.filter(r=>r.formula.includes('COUNTA(')).every(r=>r.formula.includes('IFERROR(AND($F7<>"",$F7<>"UPI"),TRUE)')),'UPI default alone does not trigger missing-field warnings');
 check(dxfXml(DXF[requiredIndex].o).includes('<fgColor rgb="FF8B1E2D"/>')&&dxfXml(DXF[requiredIndex].o).includes('<color rgb="FFFFFFFF"/>')&&dxfXml(DXF[requiredIndex].o).includes('<b/>'),'dark-red fill and bold white text serialize to Excel differential style');
 check(requiredRules.every(r=>r.formula.startsWith('AND($U7<>"Yes",'))&&!requiredRules.some(r=>/^[FGK]7:/.test(r.ref)),'optional fields and deleted rows do not receive dark-red required warnings');
 check(requiredRules.some(r=>r.ref==='D7:D'+XR&&r.formula.includes('SUMPRODUCT(--EXACT'))&&requiredRules.some(r=>r.ref==='I7:J'+XR&&r.formula.includes('$E7<>"Cashflow"')),'invalid category and conflicting Cashflow fields share warning style');
 check(sheet.cfs.some(r=>r.ref==='E7:E'+XR&&r.formula.includes('$E7="Expense"')&&DXF[r.dxf].o.fill===XC.redTint)&&sheet.cfs.some(r=>r.ref==='I7:I'+XR&&r.formula.includes('$I7="Given"')&&DXF[r.dxf].o.fill===XC.redTint),'valid Expense and Given retain their normal pale-red styles');
 check(cell(sheet,7,22).f.includes('$U7="Yes"')&&cell(sheet,7,12).f.includes('$U$7:$U7<>"Yes"'),'active dates and person order exclude deleted rows');
 check(cell(sheet,4,2).f.includes('Transactions!$U$7:$U$20000,"<>Yes"'),'transaction totals exclude deleted rows');
 check(cell(dash,80,3).f.includes('Transactions!$V$7:$V$20000')&&cell(dash,80,3).f.includes('Transactions!$U$7:$U$20000'),'dashboard reports exclude deleted rows and dates');
 check(xExpenseByCategory('B7','DATE(2026,1,1)','DATE(2027,1,1)').includes('Transactions!$U$7:$U$20000<>"Yes"')&&xPersonSum('Given','B7').includes('Transactions!$U$7:$U$20000<>"Yes"')&&xCashflowSum('Received').includes('Transactions!$U$7:$U$20000,"<>Yes"'),'category and Cashflow formulas honor Yes exclusion');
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
 check(!r.skipped&&r.out.transactions.length===5,'five sample transactions import; 19,989 default-only rows ignored');
 check(r.out.transactions[0].payment===''&&r.out.transactions[2].payment==='Net Banking','existing payment modes preserved on round-trip');
 tx.get(12)[6]='Cash';r=xParse(book);
 check(r.skipped&&r.issues.some(t=>t.includes('invalid calendar date')),'nondefault payment alone still triggers validation');tx.get(12)[6]='UPI';
 tx.get(12)[8]=0;r=xParse(book);
 check(r.skipped&&r.issues.some(t=>t.includes('invalid calendar date')),'zero amount with UPI does not bypass incomplete-row validation');delete tx.get(12)[8];
 tx.errors.add('12:6');r=xParse(book);
 check(r.skipped&&r.issues.some(t=>t.includes('Excel error')),'payment cell errors cannot be ignored as default');tx.errors.delete('12:6');
 const savedNew={...tx.get(12)};
 Object.assign(tx.get(12),{2:tx.get(7)[2],3:'New payment test',4:'Other Income',5:'Income',8:123});
 r=xParse(book);check(!r.skipped&&r.out.transactions.some(t=>t.description==='New payment test'&&t.payment==='UPI'),'new Excel transaction imports UPI default');
 tx.get(12)[6]='Cash';r=xParse(book);check(!r.skipped&&r.out.transactions.some(t=>t.description==='New payment test'&&t.payment==='Cash'),'changed payment mode is preserved');
 delete tx.get(12)[6];r=xParse(book);check(!r.skipped&&r.out.transactions.some(t=>t.description==='New payment test'&&t.payment===''),'cleared payment remains optional');tx.set(12,savedNew);
 tx.get(7)[21]='Yes';tx.get(10)[21]='Yes';
 r=xParse(book);check(!r.skipped&&r.out.transactions.length===3&&r.out.transactions.filter(t=>t.type==='Cashflow').length===1,'Yes excludes marked income and Cashflow');
 check(r.info.some(m=>m.includes('2 row(s) marked for deletion')),'deletion count in preview');
 tx.get(7)[21]='No';delete tx.get(10)[21];r=xParse(book);
 check(!r.skipped&&r.out.transactions.length===5,'selecting No or clearing Delete restores both transactions');
 tx.get(7)[21]='Blank';r=xParse(book);
 check(!r.skipped&&r.out.transactions.length===5,'legacy Blank selection remains accepted');
 tx.get(7)[21]='No';
 tx.get(7)[21]='bad';r=xParse(book);check(r.skipped&&r.issues.some(t=>t.includes('invalid Delete value')),'invalid Delete value rejected');
 tx.get(7)[21]='Delete';r=xParse(book);check(r.skipped&&r.issues.some(t=>t.includes('invalid Delete value')),'legacy Delete value is rejected under new header');
 // Emulate a previous export without default values or the defaults marker.
 const legacyTx=new Map([...tx].map(([n,cells])=>[n,{...cells}]));
 legacyTx.formulas=new Set(tx.formulas);legacyTx.errors=new Set(tx.errors);
 delete legacyTx.get(2)[22];
 for(const [n,cells] of legacyTx){if(n>=7){delete cells[21];if(n>=12)delete cells[6];}}
 const legacyBook={transactions:legacyTx,settings:book.settings};
 legacyTx.get(6)[21]='Row action';legacyTx.get(7)[21]='Delete';legacyTx.get(10)[21]='Keep';
 r=xParse(legacyBook);check(!r.skipped&&r.out.transactions.length===4,'legacy Row action Delete and Keep are compatible');
 legacyTx.get(6)[21]='Delete';legacyTx.get(7)[21]='Blank';delete legacyTx.get(10)[21];
 r=xParse(legacyBook);check(!r.skipped&&r.out.transactions.length===5,'older Delete-column workbook without defaults marker imports');
 legacyTx.get(12)[6]='UPI';r=xParse(legacyBook);
 check(r.skipped&&r.issues.some(t=>t.includes('invalid calendar date')),'legacy payment-only row without defaults marker is not silently ignored');delete legacyTx.get(12)[6];
 tx.get(6)[21]='Wrong header';r=xParse(book);
 check(r.skipped&&r.issues.some(t=>t.includes('Delete column missing')),'missing marked deletion header rejected');
 tx.get(6)[21]='Delete';tx.get(6)[24]='Row action';r=xParse(book);
 check(r.skipped&&r.issues.some(t=>t.includes('Delete column missing')),'ambiguous old and new deletion headers rejected');
 delete tx.get(6)[24];delete tx.get(7)[21];delete tx.get(10)[21];
 const date=tx.get(7)[2];tx.set(12,{2:date,3:'Description of payment',4:'Cashflow',5:'Cashflow',8:500,9:'Given',10:'Description of payment'});tx.formulas.delete('12:9');tx.formulas.add('12:10');
 r=xParse(book);check(r.skipped&&r.issues.some(t=>t.includes('Pick or enter a person')),'arbitrary Description not inferred from stale Person cache');
 tx.get(12)[10]='Rahul';tx.formulas.delete('12:10');r=xParse(book);check(!r.skipped&&r.out.transactions.find(t=>t.amount===500)?.name==='Rahul','selected existing Person imports');
 tx.get(12)[3]='Received Ram';tx.formulas.add('12:9');tx.formulas.add('12:10');r=xParse(book);check(!r.skipped&&r.out.transactions.some(t=>t.name==='Ram'&&t.cf==='Received'&&t.amount===-500),'short shortcut retained');
 tx.get(12)[3]='Given to New Person';r=xParse(book);check(!r.skipped&&r.out.transactions.some(t=>t.name==='New Person'&&t.cf==='Given'&&t.amount===500),'full shortcut retained');
 delete tx.get(12)[2];tx.get(12)[21]='Yes';r=xParse(book);check(!r.skipped&&r.out.transactions.length===5,'invalid marked row skipped safely');
 legacyTx.get(1)[20]=X_CF_DESC_V1;delete legacyTx.get(1)[22];legacyTx.set(12,{2:date,3:'New Person',4:'Cashflow',5:'Cashflow',8:500,9:'Given',10:'New Person'});legacyTx.formulas.delete('12:9');legacyTx.formulas.add('12:10');
 r=xParse(legacyBook);check(!r.skipped&&r.out.transactions.some(t=>t.name==='New Person'),'legacy V1 bare name retained');
 console.log('All Excel model/import checks completed');
})()
`,ctx);
