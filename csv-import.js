// File contents stay local. Templates always use the original examples, never edits.
(function(root){
"use strict";
const legacy={invMovements:"type,quantity,unit_rate",chartData:"label,value",compsData:"company,ev,ebitda,revenue,pat,net_debt"};
const files={
 invMovements:"stock-movements",chartData:"chart-data",compsData:"peer-companies",
 daRows:"open-items",drLeft:"reconciliation-a",drRight:"reconciliation-b",dpContracts:"prepaid-contracts",dcFlows:"cash-movements",
 pMonthlyDrivers:"monthly-drivers",pScenarioRows:"scenarios",pMISRows:"mis-periods",pCashRows:"cash-scenarios",
 pPrepaidRows:"prepaid-services",pAgeInvoices:"invoices",pAgePayments:"payments",pMatchA:"transactions-a",pMatchB:"transactions-b"
};
const fields=new Set(["reference","party","category","contract","period","id","scenario","payment_reference","invoice_reference","label","company"]);
const signed=new Set(["pMatchA","pMatchB","drLeft","drRight"]);
const ranges={growth_pct:[-100,1000],gross_margin_pct:[-100,100],variable_opex_pct:[0,1000],probability_pct:[0,100],downside_receipt_pct:[0,100],downside_delay_days:[0,365],months:[1,120]};
const fail=msg=>{throw new Error(msg)};
const headerKey=s=>s.trim().toLowerCase().replace(/[ -]+/g,"_");
function template(id,example){
 return ((legacy[id]?legacy[id]+"\n":"")+example.trim()).replace(/\r?\n/g,"\r\n")+"\r\n";
}
function parse(id,source,expected,readLine){
 const text=source.replace(/^\uFEFF/,"").replace(/\r\n?/g,"\n").trim();
 if(!text)fail("The file is empty. Download the template and add your rows.");
 if(text.length>(id.startsWith("p")?150000:180000))fail("File too long. Reduce the number of rows.");
 if(/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(text))fail("Use a UTF-8 CSV file.");
 const [first,...lines]=text.split("\n"),header=readLine(first);
 const cols=expected.split(",").map(headerKey);
 if(!header||header.length!==cols.length||header.some((x,i)=>headerKey(x)!==cols[i]))fail("Use these headers in order: "+expected);
 const data=[],seen=new Set();
 let stock=0,probability=0,lastMonth=null;
 const max=id==="chartData"?40:id==="pMonthlyDrivers"?12:500;
 for(const [index,line] of lines.entries()){
  if(!line.trim())continue;
  const invalid=msg=>fail("Row "+(index+2)+": "+msg);
  if(data.length===max)fail("This field accepts up to "+max+" data rows.");
  const cells=readLine(line);
  if(!cells)invalid("check quotation marks. Each record must fit on one line.");
  if(id==="invMovements"&&cells.length===2&&cells[0].toUpperCase()==="SALE")cells.push("");
  if(cells.length!==cols.length)invalid("expected "+cols.length+" columns. Use commas between fields and no thousands separators.");
  const row=Object.fromEntries(cols.map((col,i)=>[col,cells[i]]));
  for(const [key,v] of Object.entries(row)){
   if(key==="unit_rate"&&row.type.toUpperCase()==="SALE"&&!v)continue;
   if(!v)invalid(key+" is required.");
   if(v.length>300)invalid(key+" exceeds 300 characters.");
   if(fields.has(key))continue;
   if(key==="type"){
    if(!/^(OPEN|SALE|PURCHASE)$/i.test(v))invalid("use OPEN, PURCHASE or SALE.");
    continue;
   }
   if(key==="direction"){
    if(!/^(IN|OUT)$/i.test(v))invalid("direction must be IN or OUT.");
    continue;
   }
   if(key.endsWith("month")||key.endsWith("date")||key.startsWith("service_")){
    const monthly=key.endsWith("month"),iso=monthly?v+"-01":v;
    if(!/^(19|20|21)\d\d-\d\d-\d\d$/.test(iso)||!Number.isFinite(Date.parse(iso))||new Date(iso).toISOString().slice(0,10)!==iso)
     invalid("use a valid "+(monthly?"YYYY-MM":"YYYY-MM-DD")+" for "+key+".");
    if(id==="pMonthlyDrivers"){
     const m=Number(v.slice(0,4))*12+Number(v.slice(5));
     if(lastMonth!==null&&m!==lastMonth+1)invalid("months must be consecutive.");
     lastMonth=m;
    }
    continue;
   }
   const n=Number(v);
   if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(v)||!Number.isFinite(n))invalid(key+" must be a plain number.");
   if(ranges[key]){
    const [lo,hi]=ranges[key];
    if(n<lo||n>hi)invalid(key+" must be between "+lo+" and "+hi+".");
    if((key==="months"||key==="downside_delay_days")&&!/^\d+$/.test(v))invalid(key+" must be a whole number.");
   }else if(!legacy[id]){
    if(!/^[+-]?\d+(?:\.\d{1,2})?$/.test(v)||Math.abs(n)>1e11)invalid(key+" must be within 100 billion with up to two decimals.");
    if(n<0&&!signed.has(id)&&key!=="operating_cash")invalid(key+" cannot be negative.");
   }
  }
  if(id==="invMovements"){
   const type=row.type.toUpperCase(),q=Number(row.quantity);
   if(type==="OPEN"&&data.length)invalid("OPEN must be the first movement.");
   if(q<=0||Number(row.unit_rate)<0)invalid("quantity must be positive and rate cannot be negative.");
   if(type==="SALE"&&q>stock+Number.EPSILON*Math.max(stock,q)*8)invalid("sale exceeds available stock.");
   stock=type==="SALE"?Math.max(0,stock-q):stock+q;
   if(!Number.isFinite(stock)||!Number.isFinite(q*Number(row.unit_rate)))invalid("movement exceeds numeric limits.");
   data.push([type,row.quantity,row.unit_rate].join(","));
  }else{
   if(id==="compsData"&&(cells.slice(1,5).some(v=>Number(v)<=0)||Number(row.ev)<=Number(row.net_debt)))invalid("EV, EBITDA, revenue, PAT and equity must be positive.");
   if(id==="pScenarioRows")probability+=Number(row.probability_pct);
   if(id==="pAgeInvoices"&&row.due_date<row.issue_date)invalid("due date is before issue date.");
   if(id==="pPrepaidRows"&&(row.payment_date>row.service_start||row.service_end_inclusive<row.service_start))invalid("check payment and service dates.");
   if(["pAgeInvoices","pAgePayments","pPrepaidRows"].includes(id)&&Number(row.amount)<=0)invalid("amount must be positive.");
   if(["pAgeInvoices","pAgePayments","pMatchA","pMatchB","pMISRows","pPrepaidRows","pScenarioRows","dpContracts","daRows"].includes(id)){
    const key=id==="daRows"?JSON.stringify(cells.slice(0,2)):cells[0];
    if(seen.has(key))invalid("duplicate "+cols[0]+".");
    seen.add(key);
   }
   data.push(line.trim());
  }
 }
 if(!data.length&&id!=="pAgePayments")fail("Add at least one data row below the header.");
 if((id==="chartData"||id==="compsData"||id==="pScenarioRows")&&data.length<2)fail("Provide at least two rows of data.");
 if(id==="pMonthlyDrivers"&&data.length!==12)fail("Provide 12 consecutive months.");
 if(id==="pScenarioRows"&&Math.abs(probability-100)>1e-8)fail("Scenario probabilities must total 100%.");
 return {value:(legacy[id]?data:[expected,...data]).join("\n"),count:data.length};
}
function attach(form,readLine){
 for(const field of form.querySelectorAll("textarea")){
  const id=field.id;if(!files[id]||field.dataset.csvReady)continue;
  field.dataset.csvReady="true";
  const sample=template(id,field.defaultValue),expected=sample.split("\r\n")[0];
  const controls=document.createElement("div"),message=document.createElement("span");
  controls.className="csv-actions";message.className="csv-message";message.setAttribute("role","status");
  const name=files[id].replaceAll("-"," ");
  function button(title){
   const b=document.createElement("button");b.type="button";b.textContent=title;
   b.setAttribute("aria-label",title+" for "+name);controls.append(b);return b
  }
  const upload=button("Upload CSV"),download=button("Download template"),undo=button("Undo import");
  undo.hidden=true;
  const picker=document.createElement("input");picker.type="file";picker.accept=".csv,text/csv";picker.hidden=true;
  for(const event of ["input","change"])picker.addEventListener(event,e=>e.stopPropagation());
  controls.append(picker);field.before(controls);field.after(message);
  download.onclick=()=>{
   const a=document.createElement("a");
   a.href=URL.createObjectURL(new Blob(["\uFEFF",sample],{type:"text/csv;charset=utf-8"}));
   a.download="FincraftHub-"+files[id]+"-template.csv";document.body.append(a);a.click();a.remove();
   setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  };
  upload.onclick=()=>picker.click();
  let previous,revision=0;
  field.addEventListener("input",()=>{revision++;previous=null;undo.hidden=true;message.textContent=""});
  function replace(value){
   field.value=value;field.scrollTop=0;field.dispatchEvent(new Event("input",{bubbles:true}));
  }
  undo.onclick=()=>{if(previous!==null){replace(previous);message.dataset.error="false";message.textContent="Previous entries restored."}};
  picker.onchange=async()=>{
   const file=picker.files[0];if(!file)return;
   const before=field.value,token=revision;
   picker.value="";upload.disabled=true;
   try{
    if(!/\.csv$/i.test(file.name))fail("Select a .csv file saved as UTF-8.");
    if(file.size>1024*1024)fail("Use a CSV file up to 1 MB.");
    const bytes=await file.arrayBuffer();
    let source;
    try{source=new TextDecoder("utf-8",{fatal:true}).decode(bytes)}catch{fail("Save the CSV with UTF-8 encoding.")}
    const result=parse(id,source,expected,readLine);
    if(!field.isConnected)return;
    if(revision!==token||field.value!==before)fail("Entries changed while reading. Select the file again.");
    replace(result.value);previous=before;undo.hidden=false;
    message.dataset.error="false";
    message.textContent=result.count+" row"+(result.count===1?"":"s")+" imported. Review and run calculation.";
   }catch(e){message.dataset.error="true";message.textContent=e.message+" Entries unchanged."}
   finally{upload.disabled=false}
  };
 }
}
const api={attach,parse,template,files};
if(typeof module==="object"&&module.exports)module.exports=api;else root.FCH_CSV=api;
})(globalThis);
