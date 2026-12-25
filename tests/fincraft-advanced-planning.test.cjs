const assert=require("node:assert/strict"),{test}=require("node:test"),api=require("../fincraft-advanced-planning.js"),M=api.methods;
const metric=(o,label)=>o.metrics.find(x=>x[0]===label)[1];
const h={field:(id,l,v)=>'<input id="'+id+'" value="'+v+'">',section:s=>s};
const ids=["budget-actual","forecast","three-statement","scenario","mis","cash-forecast-13","prepaid-rollforward","invoice-aging","csv-exception-review"];
test("all nine modes have unique real method fields and an independent result",()=>{
 for(const id of ids){assert(api.has(id));const c=api.config(id,h);assert(c.f.includes("Illustrative assumptions"));assert(c.m.length>20);assert(c.f.includes('id="p'));}
 assert.equal(api.has("dcf"),false);assert.equal(api.config("dcf",h),null);
});
test("flexible budget bridge exact profit and driver variances",()=>{
 const v={pBudgetUnits:1000,pActualUnits:1200,pBudgetPrice:100,pActualPrice:110,pBudgetVC:60,pActualVC:65,pBudgetFixed:20000,pActualFixed:21000},o=M["budget-actual"](v);
 assert.equal(metric(o,"Budget profit"),20000);assert.equal(metric(o,"Flexed budget profit"),28000);assert.equal(metric(o,"Actual profit"),33000);assert.equal(metric(o,"Total profit variance"),13000);assert.deepEqual(o.rows,[["Sales volume",800000],["Sales price",1200000],["Variable unit cost",-600000],["Fixed cost",-100000],["Total",1300000]]);
 assert.throws(()=>M["budget-actual"]({...v,pActualUnits:-1}));
});
test("monthly rolling revenue uses prior month and fixed/variable opex, validates continuity",()=>{
 let rows=Array.from({length:12},(_,i)=>"2027-"+String(i+1).padStart(2,"0")+",0,40,10,10000");const o=M.forecast({pOpeningRevenue:100000,pMonthlyDrivers:rows.join("\n")});assert.equal(metric(o,"12-month revenue"),1200000);assert.equal(metric(o,"EBITDA"),240000);assert.equal(metric(o,"EBITDA margin"),20);assert.equal(o.rows.length,12);
 rows[0]="2027-01,10,40,10,10000";assert.equal(metric(M.forecast({pOpeningRevenue:100000,pMonthlyDrivers:rows.join("\n")}),"12-month revenue"),1320000);
 rows[1]="2027-05,0,40,10,10000";assert.throws(()=>M.forecast({pOpeningRevenue:100000,pMonthlyDrivers:rows.join("\n")}),/consecutive/);
});
test("linked one-period statements independently reconcile accounting equation and cash",()=>{
 const v={pOpenCash:10000,pOpenAR:20000,pOpenInv:15000,pOpenPPE:50000,pOpenAP:15000,pOpenDebt:30000,pOpenEquity:50000,pRevenue:100000,pCOGS:50000,pOpex:20000,pDA:5000,pInterest:2000,pTax:3000,pCapex:10000,pDebtDraw:5000,pDebtRepay:3000,pDividend:2000,pCloseAR:22000,pCloseInv:18000,pCloseAP:16000},o=M["three-statement"](v);
 assert.equal(metric(o,"Profit after tax"),20000);assert.equal(metric(o,"Cash from operations"),21000);assert.equal(metric(o,"Closing cash"),21000);assert.equal(metric(o,"Closing equity"),68000);assert.equal(metric(o,"Balance sheet difference"),0);assert.equal(o.rows.find(r=>r[1]==="Total assets")[3],11600000);
 assert.throws(()=>M["three-statement"]({...v,pOpenEquity:49999}),/does not balance/);assert.throws(()=>M["three-statement"]({...v,pDebtRepay:40000}),/cannot be negative/);
});
test("probability-weighted EBITDA and loss likelihood from inputs, not predictions",()=>{
 const o=M.scenario({pScenarioRows:"Downside,25,80000,30,30000\nBase,50,100000,40,25000\nUpside,25,120000,45,28000"});
 assert.equal(metric(o,"Expected EBITDA"),12500);assert.equal(metric(o,"Expected revenue"),100000);assert.equal(metric(o,"Worst EBITDA"),-6000);assert.equal(metric(o,"Best EBITDA"),26000);assert.equal(metric(o,"Probability of EBITDA loss"),25);
 assert.throws(()=>M.scenario({pScenarioRows:"Low,30,10,0,1\nHigh,60,10,10,1"}),/sum to 100/);
});
test("multi-period MIS weighted aggregate cash conversion and variances",()=>{
 const v={pMISRows:"Jan,100000,90000,50000,20000,45000,22000,25000\nFeb,120000,110000,60000,25000,55000,25000,30000"},o=M.mis(v);
 assert.equal(metric(o,"Total actual revenue"),220000);assert.equal(metric(o,"Revenue vs budget"),20000);assert.equal(metric(o,"Actual EBITDA proxy"),65000);assert.equal(metric(o,"EBITDA vs budget"),12000);assert.ok(Math.abs(metric(o,"Operating cash / EBITDA")-84.615384615)<1e-8);
 assert.throws(()=>M.mis({pMISRows:v.pMISRows.replace("Feb","Jan")}),/duplicate/);
});
test("cash downside receipts delayed/reduced, out-of-window handling, no altered payments",()=>{
 const v={pCashStart:"2026-12-28",pCashOpening:5000,pCashBuffer:3000,pCashRows:"2026-12-29,OUT,Payroll,4500,100,0\n2027-01-05,IN,Customer,10000,80,7\n2027-01-14,OUT,Supplier,3000,100,0"},o=M["cash-forecast-13"](v);
 assert.equal(metric(o,"Base ending cash"),7500);assert.equal(metric(o,"Downside ending cash"),5500);assert.equal(metric(o,"Downside minimum"),500);assert.equal(metric(o,"Peak downside buffer gap"),2500);assert.equal(metric(o,"First downside week-end gap"),1);assert.equal(o.rows[1][3],0);assert.equal(o.rows[2][3],500000);assert.equal(o.rows.length,13);
 const x=M["cash-forecast-13"]({...v,pCashRows:"2027-03-28,IN,Receipt,100,50,1"});assert.equal(metric(x,"Downside receipts beyond horizon"),50);assert.throws(()=>M["cash-forecast-13"]({...v,pCashRows:"2027-03-29,IN,Receipt,100,100,0"}),/inside/);assert.throws(()=>M["cash-forecast-13"]({...v,pCashRows:"2027-01-15,OUT,Pay,100,80,0"}),/Payments/);
});
test("daily prepaid proration across months including leap-year and exact paise",()=>{
 const o=M["prepaid-rollforward"]({pPrepaidMonth:"2027-01",pPrepaidRows:"Software,2026-12-18,2027-01-10,2027-02-09,3100"});
 assert.equal(metric(o,"Opening prepaid balance"),3100);assert.equal(metric(o,"Expense in period"),3100);assert.equal(metric(o,"Closing prepaid balance"),0);assert.deepEqual(o.rows[0],["2027-01",310000,0,220000,90000]);assert.deepEqual(o.rows[1],["2027-02",90000,0,90000,0]);
 const x=M["prepaid-rollforward"]({pPrepaidMonth:"2028-02",pPrepaidRows:"Leap,2028-02-28,2028-02-28,2028-03-01,1"});assert.equal(x.rows[0][3],67);assert.equal(x.rows[1][3],33);assert.equal(metric(x,"Closing prepaid balance"),0);
 assert.throws(()=>M["prepaid-rollforward"]({pPrepaidMonth:"2027-01",pPrepaidRows:"Late,2027-02-02,2027-02-01,2027-02-28,100"}),/on or before/);
});
test("historical aging: future items/allocations excluded, outstanding exact",()=>{
 const v={pAgeAsOf:"2026-12-31",pAgeInvoices:"A,Alpha,2026-10-01,2026-10-31,1000\nB,Beta,2026-12-01,2027-01-01,500\nC,Gamma,2027-01-01,2027-01-30,100",pAgePayments:"P1,A,2026-12-15,250\nP2,A,2027-01-05,100"},o=M["invoice-aging"](v);
 assert.equal(metric(o,"Original invoices as of date"),1500);assert.equal(metric(o,"Allocated paid as of date"),250);assert.equal(metric(o,"Outstanding"),1250);assert.equal(metric(o,"Overdue"),750);assert.equal(metric(o,"91+ days"),0);assert.equal(o.rows.length,2);assert.equal(o.rows[0][7],"61–90");
 assert.throws(()=>M["invoice-aging"]({...v,pAgePayments:"P,A,2026-12-01,1000.01"}),/exceed/);assert.throws(()=>M["invoice-aging"]({...v,pAgePayments:"P,Unknown,2026-12-01,1"}),/unknown/);
});
test("mutual unique date/amount candidates with ambiguity and exact duplicate review",()=>{
 const v={pMatchDays:2,pMatchAmount:1,pMatchA:"A1,2026-12-01,100\nA2,2026-12-05,50\nA3,2026-12-05,50",pMatchB:"B1,2026-12-02,100.50\nB2,2026-12-05,50"},o=M["csv-exception-review"](v);
 assert.equal(metric(o,"Unique candidate pairs"),1);assert.equal(metric(o,"Ambiguous A rows"),2);assert.equal(metric(o,"Unpaired B rows"),1);assert.equal(o.rows[0][6],-50);assert.match(o.rows[0][7],/review/);assert.ok(o.rows.find(r=>r[3]==="B2")[7].includes("Unpaired"));
 const sign=M["csv-exception-review"]({...v,pMatchDays:0,pMatchAmount:10,pMatchA:"A,2026-12-01,-5",pMatchB:"B,2026-12-01,5"});assert.equal(metric(sign,"Unique candidate pairs"),0);
 assert.throws(()=>M["csv-exception-review"]({...v,pMatchA:"A,2026-02-30,1"}),/invalid calendar/);assert.throws(()=>M["csv-exception-review"]({...v,pMatchA:"A,2026-12-01,1\nA,2026-12-02,1"}),/duplicate/);
 assert.equal(api.decimalCSV([["=1+1","@cmd",-1.25,"  +foo"]]),"\"'=1+1\",\"'@cmd\",-1.25,\"'  +foo\"");
});
test("calculator entry points render validated default forms without arbitrary markup",()=>{
 for(const id of ids){
  const c=api.config(id,h),fields={};for(const m of c.f.matchAll(/<(input|textarea) [^>]*id="([^"]+)"[^>]*>/g)){const tag=m[0];fields[m[2]]={value:m[1]==="textarea"?c.f.slice(m.index+tag.length,c.f.indexOf("</textarea>",m.index)).replace(/&amp;/g,"&"):tag.match(/value="([^"]*)"/)?.[1]||""}}
  let seen;const ui={$:s=>fields[s.slice(1)],metric:(...v)=>v,M:n=>"₹"+n.toFixed(2),F:n=>n.toFixed(2),results:(metrics,html,status)=>{seen={metrics,html,status}},download(){}};
  assert.equal(api.calculate(id,ui),true);assert.notEqual(seen.status,"CHECK INPUTS",id+" "+seen.html);assert.ok(seen.metrics.length>=4);assert.ok(seen.html.includes("EXPORT CSV"));
  const key=Object.keys(fields)[0];fields[key].value="";assert.equal(api.calculate(id,ui),true);assert.equal(seen.status,"CHECK INPUTS");
 }
});
