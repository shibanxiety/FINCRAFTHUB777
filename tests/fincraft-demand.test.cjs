const assert=require("node:assert/strict");
const {test}=require("node:test");
const api=require("../fincraft-demand.js");
const C=api.calculations;
test("AR/AP aging: dates, exact buckets, partial/zero open balances and party aggregation",()=>{
 const x=C["invoice-aging"]({daMode:"ar",daAsOf:"2026-12-31",daRows:"reference,party,due_date,outstanding\nA,Alpha,2026-12-31,100.00\nB,Alpha,2026-12-01,1.01\nC,Beta,2026-11-30,2.02\nD,Beta,2026-10-31,3.03\nE,Beta,2026-10-01,4.04\nF,Gamma,2027-01-10,5.05\nG,Gamma,2026-01-01,0"});
 assert.deepEqual(x.totals,[10505,101,202,303,404]);assert.equal(x.total,11515);assert.equal(x.overdue,1010);assert.equal(x.detail.length,6);assert.equal(x.parties[0][0],"Alpha");assert.equal(x.parties[0][6],10101);
 for(const daRows of ["A,X,2026-02-30,2","A,X,2026-12-31,-2","A,X,2026-12-31,2.001","A,X,2026-12-31,1\nA,X,2026-12-31,1"])assert.throws(()=>C["invoice-aging"]({daMode:"ap",daAsOf:"2026-12-31",daRows}));
 assert.throws(()=>C["invoice-aging"]({daMode:"ar",daAsOf:"2026-13-01",daRows:"A,X,2026-12-31,1"}));
});
test("CSV reconciliation: signed exact paise, duplicate ambiguity, missing or mismatched keys",()=>{
 const x=C["csv-exception-review"]({drLeft:"reference,amount\nA,10.01\nB,2\nC,-3\nD,5\nD,5",drRight:"A,10.01\nB,1.99\nD,10\nE,-3"});
 assert.deepEqual(x.counts,{"Matched":1,"Amount mismatch":1,"Only A":1,"Only B":1,"Duplicate / review":1});assert.equal(x.netDifference,1);assert.equal(x.detail.find(r=>r[0]==="D")[1],"Duplicate / review");assert.equal(x.matchedA,1001);
 const y=C["csv-exception-review"]({drLeft:'"A, 1",-12.25',drRight:'"A, 1",-12.25'});assert.equal(y.counts.Matched,1);assert.equal(y.aTotal,-1225);
 for(const drLeft of ['A,1.234','A,1,2','"",3','"bad,3','"A"x,3','A,Infinity'])assert.throws(()=>C["csv-exception-review"]({drLeft,drRight:"A,1"}));
});
test("Prepaid schedule: opening, expense, new contracts, exact residual paise and expired contract",()=>{
 const x=C["prepaid-rollforward"]({dpPeriod:"2026-12",dpContracts:"A,2026-11,12,12000\nB,2027-01,3,9000\nC,2027-01,3,1.00\nExpired,2025-01,1,99\nFuture,2028-01,2,100"});
 assert.equal(x.openingTotal,1100000);assert.equal(x.additionTotal,900100);assert.equal(x.expenseTotal,2000100);assert.equal(x.closingTotal,0);assert.equal(x.schedule[0][3],100000);assert.equal(x.schedule[1][3],400034);assert.equal(x.schedule[2][3],400033);assert.equal(x.schedule[3][3],400033);
 assert.equal(x.schedule.reduce((n,r)=>n+r[3],0),x.expenseTotal);x.schedule.forEach(r=>assert.equal(r[1]+r[2]-r[3],r[4]));
 for(const dpContracts of ["A,2027-13,3,1","A,2027-01,0,1","A,2027-01,121,1","A,2027-01,2,-1","A,2027-01,2,1\nA,2027-02,2,1"])assert.throws(()=>C["prepaid-rollforward"]({dpPeriod:"2026-12",dpContracts}));
});
test("13-week cash: period boundaries, timing gap, weekly carry and all-week identity",()=>{
 const x=C["cash-forecast-13"]({dcStart:"2026-12-28",dcOpening:"5000",dcBuffer:"3000",dcFlows:"2026-12-28,OUT,Payroll,4500\n2027-01-04,IN,Receipt,10000\n2027-03-28,OUT,Supplier,3000"});
 assert.equal(x.schedule.length,13);assert.equal(x.schedule[0][6],50000);assert.equal(x.schedule[1][3],50000);assert.equal(x.schedule[12][5],300000);assert.equal(x.closing,750000);assert.equal(x.low,50000);assert.equal(x.maxBufferGap,250000);assert.equal(x.firstBreach,1);assert.equal(x.below,1);assert.equal(x.schedule[12][2],"2027-03-28");assert.equal(x.opening+x.inTotal-x.outTotal,x.closing);
 for(const dcFlows of ["2027-03-29,IN,X,1","2026-12-27,OUT,X,1","2026-12-28,WRONG,X,1","2026-12-28,IN,X,-1"])assert.throws(()=>C["cash-forecast-13"]({dcStart:"2026-12-28",dcOpening:0,dcBuffer:0,dcFlows}));
});
test("CSV injection safety and strict limits",()=>{
 assert.equal(api.exportCSV([["=1+1","@FOO","-text",-12.25,'quoted "word"']]),"\"'=1+1\",\"'@FOO\",\"'-text\",-12.25,\"quoted \"\"word\"\"\"");
 assert.throws(()=>api.parseCSV(Array(501).fill("A,1").join("\n"),["reference","amount"],"CSV"),/500/);
 assert.throws(()=>api.parseCSV('"multi\nline",1',["reference","amount"],"CSV"),/line breaks/);
 assert.deepEqual(api.parseCSV('\uFEFFreference,amount\r\n"A, B",3.25',["reference","amount"],"CSV"),[["A, B","3.25"]]);
});
