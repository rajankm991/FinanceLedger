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
 const sb=new StyleBook(),dash=xDash(sb),sheet=xTx(sb,true),settings=xSet(sb),cash=xCf(sb,true),salary=xSal(sb,true);
 const cell=(sh,r,c)=>sh.cells.get(r*1000+c)?.v;
 const [month,cat,annual]=dash.charts.map(c=>xChart(c.spec));
 check(month.includes('barDir val="col"')&&month.includes('<c:lineChart>')&&annual.includes('barDir val="col"')&&annual.includes('<c:lineChart>'),'monthly and annual bars + balance lines retained');
 check(cat.includes('barDir val="bar"')&&cat.includes('axPos val="l"')&&cat.includes('axPos val="b"')&&cat.includes('orientation val="maxMin"'),'category chart horizontal with reversed category order');
 const spent=categoryBarList([['Food & Dining',3500],['Other',3500]],false,2026);
 const net=categoryBarList([['Food & Dining',-3500],['Cashflow',5782],['Other Investment',-5000]],true);
 check(!spent.includes('-₹3,500')&&!net.includes('-₹3,500')&&spent.split('₹3,500').length===5&&net.split('₹3,500').length===3,'both category panels and tooltips show positive spending');
 check(net.includes('>-₹5,782</b>')&&net.includes('>₹5,000</b>')&&spent.includes('data-drill-year="2026"')&&spent.includes('data-drill-type="Expense"'),'net receipts negative, investment positive and yearly drill filters retained');
 check(categoryBarList([['Refund',400]],true).includes('>-₹400</b>')&&categoryBarList([['Food',3100]],false).includes('>₹3,100</b>'),'refund and partial refund signs');
 check(cell(dash,96,3).v===3500&&cell(dash,96,3).f.includes('IFERROR(INDEX(')&&cat.includes('<c:v>3500</c:v>')&&cell(dash,96,4).v===1&&cell(dash,96,4).f.includes('>0,C96/SUM('),'Excel category graph and table show positive spending and share');
 const gave=cfRow({type:'Given',amount:1000,name:'Test'},1),got=cfRow({type:'Received',amount:1500,name:'Test'},2);
 check(amtCell(gave).includes('>₹1,000')&&amtCell(got).includes('>-₹1,500'),'web entries use lending signs');
 check(agg([gave,got]).cash===-500&&agg([gave,got]).net===500&&agg([gave]).net===-1000,'lending and available cash use opposite signs');
 check(cfStatus(500)==='owes you'&&cfStatus(-500)==='you owe'&&cfStatus(0)==='settled'&&cfMoney(-0.001)==='₹0','net status including sub-cent rounding');
 check(cfMoney(500)==='₹500'&&cfMoney(-500)==='-₹500'&&cfMoney(0)==='₹0','Cashflow omits plus, keeps minus and displays zero');
 check(cfBalanceBadge(-3588).includes('Needs to pay')&&cfBalanceBadge(-3588,true).includes('Needs to pay')&&!cfBalanceBadge(0)&&cfBalanceBadge(1).includes('Needs to receive'),'Cashflow payment and receipt badges');
 check(cfBalanceBadge(0,true).includes('Net zero')&&cfBalanceBadge(1,true).includes('Needs to receive'),'Cashflow zero and positive labels');
 const prev=S,oldF=ui.f,oldGet=document.getElementById,els={};
 document.getElementById=id=>els[id]??={style:{},classList:{add(){},remove(){},toggle(){}}};
 S=sampleLedger();S.transactions[3].amount=5000;S.transactions[4].amount=-8588;
 ui.f={type:'Cashflow',year:'',month:'',q:'',cat:'',person:''};
 for(const width of [390,1440]){
  window.innerWidth=width;
  const oldMonth=ui.month;ui.month=1;
  S.transactions[3].amount=5000;S.transactions[4].amount=-8588;
  const overview=vHome();
  check(overview.includes('ov-standard')&&overview.includes('2026 financial overview')&&overview.includes('January 2026')&&overview.includes('All-time details'),'dashboard overview sections '+width);
  check(!/Ledger insights|Ask AI/i.test(overview)&&overview.includes('Spending insights')&&overview.includes('data-drill-type="Cashflow"'),'clean dashboard with Cashflow drill links '+width);
  check(overview.includes('Food &amp; Dining · ₹3,500')&&overview.includes('January · ₹3,500')&&overview.includes('data-drill-cat="Food &amp; Dining"'),'spending category and month drill links '+width);
  check(overviewInsights(2024,[],[],{count:1}).includes('No positive net expenses recorded for 2024.')&&overviewInsights(2024,[],[],{count:0}).includes('No transactions recorded for 2024.'),'year-specific empty spending states '+width);
  check(overview.split('Needs to pay').length===2&&overview.split('panel ov-detail')[1].split('</section>')[0].includes('Needs to pay'),'payment badge only in all-time details '+width);
  check(overview.includes('5 transactions')&&overview.split('class="ov-track"').length===3&&overview.split('7.0%').length>=3&&overview.includes('Savings rate'),'two ratio bars and transaction count '+width);
  const ratios=[...overview.matchAll(/<div class="ov-ratios"[^>]*>.*?Savings rate/g)];
  check(ratios.length===2&&ratios.every(([block])=>!/(data-fl-drill|onclick|tabindex|role="button")/.test(block)),'static expense bars and savings rates '+width);
  const budget=vBudget();
  check(budget.includes('kpi budget-remaining')&&budget.includes('clear-action budget-add" onclick="catForm()"'),'transparent remaining and working Add action '+width);
  check(overviewRatio({income:0,expense:120,rate:0}).includes('width:0%')&&overviewRatio({income:100,expense:120,rate:0}).includes('width:100%')&&overviewRatio({income:100,expense:120,rate:0}).includes('120.0%'),'zero income and capped bar with uncapped label '+width);
  ui.month=oldMonth;
  drawCf();drawTxn();
  for(const [key,markup] of [['cashflow',els.cfSummary.innerHTML],['transactions',els.txSummary.innerHTML],['dashboard',vHome()]]){
   check(markup.includes('-₹3,588')&&markup.includes('Needs to pay')&&!markup.includes('Net payable'),key+' negative markup '+width);
  }
  S.transactions[3].amount=8588;S.transactions[4].amount=-5000;
  check(vHome().split("Needs to receive").length===2,"single all-time receivable badge "+width);
  drawCf();drawTxn();
  for(const [key,markup] of [['cashflow',els.cfSummary.innerHTML],['transactions',els.txSummary.innerHTML],['dashboard',vHome()]]){
   check(markup.includes('>₹3,588</div>')&&markup.includes('Needs to receive')&&!markup.includes('Net receivable')&&!markup.includes('Needs to pay'),key+' positive markup '+width);
  }
 }
 document.getElementById=oldGet;S=prev;ui.f=oldF;window.innerWidth=1200;
 {
  const original=S;S=sampleLedger();ui.year=2026;ui.month=1;ui.homeDetails='graphs';
  const charts=vHome();
  check(charts.includes('data-period="monthly"')&&charts.includes('data-period="annual"')&&charts.split('onclick="toggleTrend(this)"').length===9,'monthly and annual legends');
  const points=[...charts.matchAll(/<(rect|circle) [^>]*data-fl-drill[^>]*>/g)].map(m=>m[0]);
  check(points.length===8&&points.every(tag=>tag.includes('data-drill-year="2026"')&&tag.includes('onkeydown=')),'only recorded periods have keyboard chart actions');
  check(points.some(tag=>tag.includes('data-drill-type="Expense"')&&tag.includes('data-drill-month="1"'))&&points.filter(tag=>tag.includes('<circle')&&tag.includes('data-drill-type=""')).length===2,'bars open relevant types and points open whole periods');
  const svg={dataset:{}},chart={dataset:{period:'monthly'},querySelectorAll:()=>[],querySelector:()=>svg};
  const toggle=i=>toggleTrend({closest:()=>chart,dataset:{series:String(i)}});
  toggle(1);check(svg.dataset.mask==='2'&&vHome().includes('data-series="1" style="display:none"')&&!ui.hiddenSeries.annual,'independent series visibility and redraw');
  toggle(2);toggle(3);toggle(0);check(svg.dataset.mask==='14','keep at least one series visible');
  toggle(2);toggle(3);
  ui.homeDetails='tables';ui.month=2;
  const empty=vHome().split('panel fl-month-panel')[1].split('</section>')[0];
  check(!empty.includes('data-fl-drill'),'no actions for empty month');
  S.transactions=[{date:'2026-01-12',type:'Income',amount:100},{date:'2026-01-13',type:'Expense',amount:100,category:'Food'}];
  ui.month=1;
  const zero=vHome().split('panel fl-month-panel')[1].split('</section>')[0];
  check(zero.includes('data-drill-type="Income"')&&!zero.includes('data-drill-type="Investment"')&&zero.includes('data-drill-type=""'),'offsetting transactions stay accessible');
  const oldRender=render,oldMedia=window.matchMedia,oldHistory=window.history,oldScroll=window.scrollTo;
  const stack=[];window.history={state:null,replaceState(s){this.state=s},pushState(s){stack.push(this.state);this.state=s},back(){this.state=stack.pop();desktopRestore(this.state.ledgerView)}};
  render=()=>{};window.scrollTo=(x,y)=>{window.scrollY=y};window.matchMedia=()=>({matches:true});
  ui.tab='home';ui.homeDetails='graphs';window.scrollY=712;
  dashboardDrill({dataset:{drillType:'Expense',drillYear:'2026',drillMonth:'1'}});
  check(ui.tab==='ledger'&&txFiltered().length===1&&desktopPrevious().tab==='home','dashboard navigation filters records');
  ui.f.q='Food';go('settings');ui.year=2025;ui.month=7;ui.f.q='';
  desktopBack();check(ui.tab==='ledger'&&ui.f.q==='Food'&&ui.year===2026,'desktop Back restores previous transaction filters');
  desktopBack();check(ui.tab==='home'&&ui.month===1&&ui.homeDetails==='graphs'&&ui.hiddenSeries.monthly===2&&window.scrollY===712&&!desktopPrevious(),'desktop Back restores selected period, chart, scroll and visible series');
  desktopBack();check(ui.tab==='home'&&stack.length===0,'Back stays in app');
  clearDesktopNav();window.history=oldHistory;window.matchMedia=oldMedia;window.scrollTo=oldScroll;render=oldRender;ui.homeDetails='tables';ui.hiddenSeries={};S=original;
 }
 const before=S;S=attachLending({settings:before.settings,transactions:[gave,got]});
 check(cfPeopleHtml().includes('>-₹500</div>')&&cfPeopleHtml().includes('you owe'),'person list keeps payable minus');
 S.transactions=[gave];check(cfPeopleHtml().includes('>₹1,000</div>')&&cfPeopleHtml().includes('owes you'),'person list shows positive receivable');
 S=before;
 check(net.includes('class="neg">-₹5,782')&&categoryBarList([['Cashflow',-500]],true).includes('class="pos">₹500'),'category lending signs and colors');
 check(cell(sheet,10,8)===10000&&cell(sheet,11,8)===-5000&&cell(cash,7,5).v===5000&&cell(cash,7,6).v==='owes you','Excel transaction and person signs agree');
 check(xCashflowFormat('Given').startsWith('"₹"')&&xCfNetFormat().startsWith('"₹"')&&xCashflowFormat('Received').includes('−₹')&&xCfNetFormat().includes('−₹'),'Excel direction and net number formats');
 const dv=sheet.valid.find(x=>x.ref==='J7:J'+XR);
 check(dv?.f.includes('$W$2:$W$')&&dv.f.includes('$W$1+1')&&dv.warn&&cell(sheet,2,23).v==='Rahul','existing Person dropdown is same-sheet list and allows custom names');
 check(cell(sheet,1,23).f.includes('MAX($L$7:$L$20000)')&&cell(sheet,2,24).f.includes('MATCH(1,$L$7:$L$20000')&&cell(sheet,2,23).f.includes('MATCH(1,$Y$2:$Y$')&&cell(cash,7,2).f.includes('Transactions!W2'),'live sorted Person list and Cashflow report share source');
 check(sheet.valid.some(v=>v.ref==='F7:F'+XR&&v.f.includes('$AC$1'))&&cell(sheet,1,29).f.includes('MAX($Z$7:$Z$20000)')&&cell(sheet,7,26).f.includes('$U7="Yes"'),'Payment dropdown includes newly typed active modes');
 check([14,15,19].every(c=>cell(sheet,1,c).f.includes('COUNT(Settings!')&&cell(sheet,2,c).f.includes('MATCH(')),'all scoped category lists refresh and sort from Settings');
 check(cat.includes('Dashboard!$B$96:$B$107')&&cat.includes('Dashboard!$C$96:$C$107')&&annual.includes('Dashboard!$S$2:$S$13')&&annual.includes('Dashboard!$W$2:$W$13')&&annual.includes('plotVisOnly val="0"')&&cell(dash,1,18).f.includes('$L$3')&&dash.valid.some(v=>v.ref==='L3'),'charts directly link to live category ranking and formula-driven annual window');
 check(cell(dash,1,15).f.includes('Transactions!$O$1+MAX(Transactions!$AD$7:$AD$20000)')&&cell(dash,2,17).f.includes('COUNTIF')&&cell(sheet,7,30).f.includes('$U7="Yes"'),'expense rank includes live Settings and historical active names');
 check(cell(dash,2,14).f.includes('MINIFS')&&[...dash.cells.values()].some(c=>c.c===6&&c.v?.f?.includes('IF(N2="","",N2)')),'annual table reads expanding year selector list');
 check([...salary.cells.values()].some(c=>c.c===2&&c.v?.f?.includes('LARGE(')&&c.v.f.includes('IFERROR'))&&[...salary.cells.values()].some(c=>c.v?.f?.includes('MAXIFS'))&&[...salary.cells.values()].some(c=>c.v?.f?.includes('YEAR($B')&&c.v.f.includes('MONTH($B')),'salary revision and financial-year report sources are formula-driven');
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
 check(sheet.cfs.some(r=>r.ref==='E7:E'+XR&&r.formula.includes('$E7="Expense"')&&DXF[r.dxf].o.fill===XC.redTint)&&sheet.cfs.some(r=>r.ref==='I7:I'+XR&&r.formula.includes('$I7="Given"')&&DXF[r.dxf].o.fill===XC.greenTint),'Expense stays red and Given uses receivable green');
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
 tx.get(10)[8]=-10000;tx.get(11)[8]=5000;
 const oldSigns=xParse(book);check(!oldSigns.skipped&&agg(oldSigns.out.transactions).cash===5000,'older opposite signs still import by direction');
 tx.get(10)[8]=10000;tx.get(11)[8]=-5000;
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
