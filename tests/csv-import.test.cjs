const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const csv=require("../csv-import.js");
const read=file=>fs.readFileSync(path.join(__dirname,"..",file),"utf8");
const readLine=new Function(read("fincraft-part-03.txt").match(/^function readCsvLine.*$/m)[0]+";return readCsvLine")();
const parse=(id,text,header)=>csv.parse(id,text,header,readLine);
const stock=(body)=>parse("invMovements","type,quantity,unit_rate\n"+body,"type,quantity,unit_rate");
test("Templates use the calculator's original sample data and all CSV fields are covered",()=>{
 const forms=read("fincraft-part-01.txt")+read("fincraft-part-02.txt");
 const app=[...forms.matchAll(/<textarea id="(\w+)"[^>]*>([^<]*)<\/textarea>/g)].map(m=>[m[1],m[2].replaceAll("\\n","\n")]);
 const config={field:()=>"",section:()=>""};
 for(const [api,ids] of [
  [require("../fincraft-demand.js"),["invoice-aging","csv-exception-review","prepaid-rollforward","cash-forecast-13"]],
  [require("../fincraft-advanced-planning.js"),["invoice-aging","csv-exception-review","prepaid-rollforward","cash-forecast-13","forecast","scenario","mis"]]
 ])for(const id of ids){
  for(const m of api.config(id,config).f.matchAll(/<textarea[^>]*id="(\w+)"[^>]*>([^<]*)<\/textarea>/g))app.push([m[1],m[2]]);
 }
 assert.deepEqual(app.map(x=>x[0]).sort(),Object.keys(csv.files).sort());
 for(const [id,sample] of app){
  const file=csv.template(id,sample);
  const result=parse(id,"\uFEFF"+file,file.split("\r\n")[0]);
  assert.equal(result.value,sample,id)
 }
});
test("Stock import accepts quoted fields, orders and blank sale rates",()=>{
 assert.equal(stock('"OPEN",20,10\nsale,5\npurchase,2,0').value,"OPEN,20,10\nSALE,5,\nPURCHASE,2,0");
 for(const raw of ["OPEN,5,2\nSALE,6,","OPEN,5,2\nOPEN,1,4","PURCHASE,1,","OPEN,0,2","OPEN,NaN,20","OPEN,1,-5","OPEN,1,2,3"])assert.throws(()=>stock(raw),/Row [23]/)
});
test("Reject incorrect headers, invalid dates, malformed quotes, currency separators and extra rows",()=>{
 const a=(text)=>parse("drLeft",text,"reference,amount");
 assert.equal(a('REFERENCE,Amount\r\n"Acme, Inc.",-12.50').count,1);
 for(const data of ["amount,reference\n50,A","reference,amount\nA,50.003","reference,amount\nA,\"1,000\"","reference,amount\n\"A,5","reference,amount\n"+"A,2\n".repeat(501)])assert.throws(()=>a(data));
 assert.throws(()=>parse("daRows","reference,party,due_date,outstanding\n1,B,2026-02-29,1","reference,party,due_date,outstanding"),/YYYY-MM-DD/);
 assert.throws(()=>parse("chartData","label,value\n"+"A,10\n".repeat(41),"label,value"),/40/);
});
test("Advanced templates enforce consecutive months and balanced scenario weights",()=>{
 const h="scenario,probability_pct,revenue,gross_margin_pct,opex";
 assert.throws(()=>parse("pScenarioRows",h+"\nA,20,10,10,10\nB,50,20,20,10",h),/100%/);
 const header="month,growth_pct,gross_margin_pct,variable_opex_pct,fixed_opex";
 assert.throws(()=>parse("pMonthlyDrivers",header+"\n2026-01,10,10,10,10\n2026-03,20,20,20,10",header),/consecutive/);
});
