/* FincraftHub demand-led, browser-only accounting workflows. No external data or service dependency. */
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.FCH_DEMAND=api;})(typeof window!=="undefined"?window:globalThis,function(){
"use strict";
const tools=[
 ["invoice-aging","AR / AP Aging","Accounting","▤","Bucket outstanding customer or supplier balances by due date; prioritise exceptions and export the invoice detail.","AGING · OPEN ITEMS",1,0],
 ["csv-exception-review","CSV Reconciliation","Accounting","▤","Compare two reference-and-amount lists. Isolate unique matches, mismatched amounts, missing references and duplicate exceptions.","TWO-LIST · RECONCILIATION",1,0],
 ["prepaid-rollforward","Prepaid Expense Schedule","Accounting","▤","Roll contract-level prepaid costs and monthly expense into a 12-month schedule with opening and closing balances.","MONTHLY · ROLL-FORWARD",1,0],
 ["cash-forecast-13","13-Week Cash Forecast","FP&A","↗","Project dated cash receipts and payments, identify low-cash weeks and compare against your minimum buffer.","TREASURY · CASH BUFFER",1,0]
];
const E=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fail=m=>{throw new Error(m)};
const DAY=86400000, LIMIT=1e13;
function amount(raw,label,signed=false){
 const s=String(raw??"").trim();
 if(!/^[+-]?\d+(?:\.\d{1,2})?$/.test(s))fail(label+": use a number with at most two decimal places (no currency signs or separators).");
 const sign=s[0]==="-"?-1:1, [whole,fraction=""]=s.replace(/^[+-]/,"").split("."), p=sign*(Number(whole)*100+Number(fraction.padEnd(2,"0")));
 if(!Number.isSafeInteger(p)||Math.abs(p)>LIMIT||(!signed&&p<0))fail(label+": amount is negative or outside the supported range.");
 return p;
}
function sum(...v){const t=v.reduce((a,b)=>a+b,0);if(!Number.isSafeInteger(t)||Math.abs(t)>LIMIT)fail("Total exceeds the supported amount range.");return t;}
function date(s,label){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(s)||s.slice(0,4)<"1900"||s.slice(0,4)>"2199")fail(label+": use a valid YYYY-MM-DD date (1900–2199).");
 const n=Date.parse(s+"T00:00:00Z"), d=new Date(n);
 if(!Number.isFinite(n)||d.toISOString().slice(0,10)!==s)fail(label+": invalid calendar date.");
 return n/DAY;
}
const iso=n=>new Date(n*DAY).toISOString().slice(0,10);
function month(s,label){if(!/^\d{4}-\d{2}$/.test(s))fail(label+": use YYYY-MM.");const d=new Date(date(s+"-01",label)*DAY);return d.getUTCFullYear()*12+d.getUTCMonth();}
const monthText=n=>String(Math.floor(n/12)).padStart(4,"0")+"-"+String(n%12+1).padStart(2,"0");
function csv(raw,headers,label){
 if(typeof raw!=="string"||raw.length>180000)fail(label+": use at most 180,000 characters.");
 let rows=[],row=[],cell="",quoted=false,closed=false;
 function pushCell(){row.push(cell.trim());cell="";closed=false;}
 function pushRow(){pushCell();if(row.some(x=>x!==""))rows.push(row);row=[];}
 const s=raw.replace(/^\uFEFF/,"").replace(/\r\n?/g,"\n");
 for(let i=0;i<s.length;i++){
  const c=s[i];
  if(quoted){if(c==='"'){if(s[i+1]==='"'){cell+='"';i++;}else{quoted=false;closed=true;}}else if(c==="\n")fail(label+": quoted fields cannot contain line breaks.");else cell+=c;continue;}
  if(c===","){pushCell();continue;}if(c==="\n"){pushRow();continue;}
  if(closed){if(c===" "||c==="\t")continue;fail(label+": unexpected text after closing quote.");}
  if(c==='"'){if(cell.trim()!=="")fail(label+": malformed CSV quote.");cell="";quoted=true;}else cell+=c;
 }
 if(quoted)fail(label+": unclosed quoted field.");pushRow();
 if(rows[0]?.map(x=>x.toLowerCase()).join(",")===headers.join(","))rows.shift();
 if(!rows.length||rows.length>500)fail(label+": enter 1–500 data rows.");
 return rows.map((r,i)=>{if(r.length!==headers.length||r.some(x=>x.length>300))fail(label+" row "+(i+1)+": expected "+headers.length+" columns and fields up to 300 characters.");return r;});
}
const required=(s,label)=>s||fail(label+": required.");
const csvMoney=n=>n/100;
function aging(v){
 if(!["ar","ap"].includes(v.daMode))fail("Select AR or AP.");
 const asOf=date(v.daAsOf,"As-of date"), rows=csv(v.daRows,["reference","party","due_date","outstanding"],"Open items"), seen=new Set(), buckets=["Current / due today","1–30","31–60","61–90","91+"], totals=[0,0,0,0,0], parties=new Map(), detail=[];
 for(const [ref,party,due,raw] of rows){required(ref,"Reference");required(party,"Party");const key=JSON.stringify([ref,party]);if(seen.has(key))fail("Duplicate reference for the same party: consolidate or correct the open item.");seen.add(key);
  const past=asOf-date(due,"Due date"), p=amount(raw,"Outstanding balance"), i=past<=0?0:past<=30?1:past<=60?2:past<=90?3:4;
  totals[i]=sum(totals[i],p);if(!parties.has(party))parties.set(party,[0,0,0,0,0]);let pt=parties.get(party);pt[i]=sum(pt[i],p);
  if(p>0)detail.push([ref,party,due,Math.max(0,past),buckets[i],p]);
 }
 const total=sum(...totals), overdue=sum(...totals.slice(1));
 detail.sort((a,b)=>b[3]-a[3]||b[5]-a[5]);
 return {buckets,totals,total,overdue,parties:Array.from(parties,([p,t])=>[p,...t,sum(...t)]).filter(r=>r[6]>0).sort((a,b)=>b[6]-a[6]),detail};
}
function reconcile(v){
 function list(raw,label){const rows=csv(raw,["reference","amount"],label), map=new Map();let total=0;for(const [ref,value] of rows){required(ref,label+" reference");const p=amount(value,label+" amount",true);if(!map.has(ref))map.set(ref,[]);map.get(ref).push(p);total=sum(total,p);}return {map,total,count:rows.length};}
 const a=list(v.drLeft,"List A"),b=list(v.drRight,"List B"),keys=new Set([...a.map.keys(),...b.map.keys()]),detail=[],counts={"Matched":0,"Amount mismatch":0,"Only A":0,"Only B":0,"Duplicate / review":0};let matchedA=0;
 for(const ref of keys){const x=a.map.get(ref)||[],y=b.map.get(ref)||[],sa=sum(...x),sb=sum(...y);let status=x.length>1||y.length>1?"Duplicate / review":!x.length?"Only B":!y.length?"Only A":sa!==sb?"Amount mismatch":"Matched";counts[status]++;if(status==="Matched")matchedA=sum(matchedA,sa);detail.push([ref,status,x.length,y.length,sa,sb,sum(sa,-sb)]);}
 detail.sort((x,y)=>(x[1]==="Matched")-(y[1]==="Matched"));
 return {counts,detail,aTotal:a.total,bTotal:b.total,aCount:a.count,bCount:b.count,netDifference:sum(a.total,-b.total),matchedA};
}
function prepaid(v){
 const start=month(v.dpPeriod,"Start month"), rows=csv(v.dpContracts,["reference","start_month","months","amount"],"Contracts"), seen=new Set(), contracts=[];
 for(const [ref,startRaw,termRaw,raw] of rows){required(ref,"Contract reference");if(seen.has(ref))fail("Duplicate contract reference.");seen.add(ref);
  if(!/^\d+$/.test(termRaw)||Number(termRaw)<1||Number(termRaw)>120)fail("Contract duration must be 1–120 whole months.");
  const term=Number(termRaw),p=amount(raw,"Prepaid amount"),s=month(startRaw,"Contract start month");if(p===0)fail("Prepaid amount must be positive.");
  contracts.push({ref,term,p,s});
 }
 function spent(c,m){const n=Math.min(c.term,Math.max(0,m-c.s)), q=Math.floor(c.p/c.term),rem=c.p%c.term;return q*n+Math.min(n,rem);}
 const schedule=[],details=[];let openingTotal=0,additionTotal=0,expenseTotal=0,closingTotal=0;
 for(const c of contracts){
  const opening=c.s<start?sum(c.p,-spent(c,start)):0, addition=c.s>=start&&c.s<start+12?c.p:0, expense=spent(c,start+12)-spent(c,start),closing=sum(opening,addition,-expense);
  openingTotal=sum(openingTotal,opening);additionTotal=sum(additionTotal,addition);expenseTotal=sum(expenseTotal,expense);closingTotal=sum(closingTotal,closing);
  details.push([c.ref,monthText(c.s),c.term,c.p,opening,addition,expense,closing]);
 }
 for(let m=start;m<start+12;m++){let opening=0,add=0,expense=0;for(const c of contracts){if(c.s<m)opening=sum(opening,c.p,-spent(c,m));if(c.s===m)add=sum(add,c.p);expense=sum(expense,spent(c,m+1)-spent(c,m));}schedule.push([monthText(m),opening,add,expense,sum(opening,add,-expense)]);}
 return {openingTotal,additionTotal,expenseTotal,closingTotal,schedule,details};
}
function cash(v){
 const start=date(v.dcStart,"First week start"), opening=amount(v.dcOpening,"Opening cash",true),buffer=amount(v.dcBuffer,"Minimum cash buffer"), rows=csv(v.dcFlows,["date","direction","category","amount"],"Cash movements"), weeks=Array.from({length:13},()=>({in:0,out:0})), detail=[];
 for(const [d,dir0,category,raw] of rows){const day=date(d,"Cash movement date"),dir=dir0.toLowerCase();required(category,"Category");if(!["in","out"].includes(dir))fail("Direction must be IN or OUT.");const i=Math.floor((day-start)/7);if(i<0||i>=13)fail("Cash movement date falls outside the 13-week horizon.");const p=amount(raw,"Cash movement");weeks[i][dir]=sum(weeks[i][dir],p);detail.push([d,dir.toUpperCase(),category,p]);}
 let current=opening,low=opening,minWeek=0,inTotal=0,outTotal=0,below=0,firstBreach=null;const schedule=[];
 for(let i=0;i<13;i++){const w=weeks[i],end=sum(current,w.in,-w.out),gap=Math.max(0,sum(buffer,-end));if(end<low){low=end;minWeek=i+1;}if(gap>0){below++;if(firstBreach===null)firstBreach=i+1;}schedule.push([i+1,iso(start+i*7),iso(start+i*7+6),current,w.in,w.out,end,gap]);current=end;inTotal=sum(inTotal,w.in);outTotal=sum(outTotal,w.out);}
 return {opening,buffer,closing:current,low,minWeek,below,firstBreach,inTotal,outTotal,maxBufferGap:Math.max(0,sum(buffer,-low)),schedule,detail};
}
const calculations={"invoice-aging":aging,"csv-exception-review":reconcile,"prepaid-rollforward":prepaid,"cash-forecast-13":cash};
const defs={
 "invoice-aging":{controls:["daMode","daAsOf","daRows"],method:"Outstanding balances at the selected as-of date are grouped by days after invoice due date. Current includes future and due-today items."},
 "csv-exception-review":{controls:["drLeft","drRight"],method:"Match case-sensitive trimmed references only when exactly one row exists in each file and signed amounts agree to two decimal places. Duplicate references always require human review, even if totals agree."},
 "prepaid-rollforward":{controls:["dpPeriod","dpContracts"],method:"Opening balance + new prepayments − straight-line monthly expense = closing balance. Contracts start on the first of a month; whole-month service periods only. Residual hundredths are allocated to the earliest months."},
 "cash-forecast-13":{controls:["dcStart","dcOpening","dcBuffer","dcFlows"],method:"Weekly closing cash = opening cash + expected cash receipts − payments. Each date is assigned to one of thirteen consecutive seven-day periods."}
};
const box=(id,label,value,hint)=>'<div class="field full"><label for="'+id+'">'+label+'</label><textarea id="'+id+'" spellcheck="false" rows="7">'+E(value)+'</textarea><span class="field-hint">'+hint+'</span></div>';
const textField=(id,label,type,value)=>'<div class="field"><label for="'+id+'">'+label+'</label><input id="'+id+'" type="'+type+'" value="'+E(value)+'"></div>';
function config(id,u){if(!defs[id])return null;let f="";
 switch(id){
 case"invoice-aging":f=u.section("01 / REPORT BASIS")+'<div class="field"><label for="daMode">Report type</label><select id="daMode"><option value="ar">Accounts receivable</option><option value="ap">Accounts payable</option></select></div>'+textField("daAsOf","As-of date","date","2026-12-31")+u.section("02 / OPEN ITEMS")+box("daRows","Paste open-item CSV","reference,party,due_date,outstanding\nINV-001,Client A,2026-12-31,10000\nINV-002,Client B,2026-11-30,2500\nINV-003,Client A,2026-09-30,500","One outstanding amount per party + reference as of the report date, after allocated payments and credit notes. No direct negative balances. ISO dates; optional header.");break;
 case"csv-exception-review":f=u.section("01 / LIST A")+box("drLeft","List A CSV","reference,amount\nA-01,1000\nA-02,250\nA-03,300\nA-04,400\nA-04,100","Two columns: reference, signed amount. Use a shared stable reference on both lists; no currency symbols.")+u.section("02 / LIST B")+box("drRight","List B CSV","reference,amount\nA-01,1000\nA-02,240\nA-04,500\nA-05,700","One row per transaction; duplicates are deliberately not auto-matched. No bank access or fuzzy matching.");break;
 case"prepaid-rollforward":f=u.section("01 / FORECAST WINDOW")+textField("dpPeriod","First reporting month","month","2026-12")+u.section("02 / CONTRACT LIST")+box("dpContracts","Contract CSV","reference,start_month,months,amount\nInsurance,2026-11,12,12000\nSoftware,2027-01,3,9000","First-of-month service start, whole-month term (1–120), positive cost excluding recoverable taxes when applicable. Unique contract reference.");break;
 case"cash-forecast-13":f=u.section("01 / CURRENT CASH")+textField("dcStart","First week start","date","2026-12-28")+u.field("dcOpening","Opening available cash",5000,"₹")+u.field("dcBuffer","Minimum cash buffer",3000,"₹")+u.section("02 / DATED RECEIPTS AND PAYMENTS")+box("dcFlows","Expected movement CSV","date,direction,category,amount\n2026-12-29,OUT,Payroll,4500\n2027-01-05,IN,Customer receipt,10000\n2027-01-14,OUT,Supplier,3000","Include only expected cash movements within the 91-day period. Direction IN or OUT; nonnegative amounts. Use expected payment dates, not invoice dates.");break;
 }
 return {f:'<p class="field-hint">Illustrative entries only. Replace them with your own records. All calculations run in your browser; saving may sync inputs to your signed-in account.</p><div class="tool-form-grid">'+f+'</div>',m:defs[id].method};
}
function table(title,heads,rows){return '<h3>'+E(title)+'</h3><div class="budget-table-wrap"><table class="data-table"><thead><tr>'+heads.map(x=>'<th>'+E(x)+'</th>').join("")+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(x=>'<td>'+E(x)+'</td>').join("")+'</tr>').join("")+'</tbody></table></div>';}
function exportCSV(rows){return rows.map(row=>row.map(x=>typeof x==="number"?String(x):'"'+(/^[=+\-@\t\r]/.test(String(x))?"'":"")+String(x??"").replace(/"/g,'""')+'"').join(",")).join("\n");}
function display(id,o,u){
 const {metric,results,M,F,$}=u,m=n=>M(n/100), n=n=>F(n,0);let metrics=[],note="",tables=[],exports=[];
 const add=(title,h,rows)=>{tables.push(table(title,h,rows));};
 const exp=(title,h,rows)=>exports.push({title,rows:[h,...rows]});
 switch(id){
 case"invoice-aging":{
  const h=["Party",...o.buckets,"Total"],d=["Reference","Party","Due date","Days past due","Bucket","Outstanding"];
  metrics=[metric("Total outstanding",m(o.total)),metric("Overdue",m(o.overdue)),metric("Overdue share",o.total?F(100*o.overdue/o.total)+"%":"—"),metric("91+ days",m(o.totals[4])),metric("Open invoices",n(o.detail.length))];
  note="Due-date aging of the supplied open items only. Confirm against the ledger and applied receipts/credits. It cannot detect unrecorded or unbilled items.";
  add("Aging buckets",["Bucket","Outstanding"],o.buckets.map((b,i)=>[b,m(o.totals[i])]));add("By party",h,o.parties.map(r=>[r[0],...r.slice(1).map(m)]));add("Open item detail",d,o.detail.map(r=>[...r.slice(0,5),m(r[5])]));
  exp("Aging detail",d,o.detail.map(r=>[...r.slice(0,5),csvMoney(r[5])]));exp("Party summary",h,o.parties.map(r=>[r[0],...r.slice(1).map(csvMoney)]));break;}
 case"csv-exception-review":{
  const h=["Reference","Status","Rows A","Rows B","Total A","Total B","A less B"];
  metrics=[metric("Unique exact matches",n(o.counts.Matched)),metric("Amount mismatches",n(o.counts["Amount mismatch"])),metric("Only A",n(o.counts["Only A"])),metric("Only B",n(o.counts["Only B"])),metric("Duplicate references",n(o.counts["Duplicate / review"])),metric("List A",m(o.aTotal)),metric("List B",m(o.bTotal)),metric("Net difference (A − B)",m(o.netDifference))];
  note="A zero net difference does not prove reconciliation. Exceptions require review; verify referenced documents before posting or clearing anything.";
  add("Reference-level review",h,o.detail.map(r=>[...r.slice(0,4),...r.slice(4).map(m)]));exp("Exception review",h,o.detail.map(r=>[...r.slice(0,4),...r.slice(4).map(csvMoney)]));break;}
 case"prepaid-rollforward":{
  const h=["Month","Opening","Additions","Expense","Closing"],d=["Contract","Start month","Months","Contract amount","Opening","Additions","Expense","Closing"];
  metrics=[metric("Opening balance",m(o.openingTotal)),metric("New prepayments",m(o.additionTotal)),metric("Expense in period",m(o.expenseTotal)),metric("Closing balance",m(o.closingTotal))];
  note="Straight-line whole-month schedule assumes payment at service start; validate service recognition dates and separately handle contracts paid in advance of the service month, cancellations or mid-month adjustments. Not a statutory accounting opinion.";
  add("12-month roll-forward",h,o.schedule.map(r=>[r[0],...r.slice(1).map(m)]));add("Contract reconciliation",d,o.details.map(r=>[...r.slice(0,3),...r.slice(3).map(m)]));exp("Monthly schedule",h,o.schedule.map(r=>[r[0],...r.slice(1).map(csvMoney)]));exp("Contract detail",d,o.details.map(r=>[...r.slice(0,3),...r.slice(3).map(csvMoney)]));break;}
 case"cash-forecast-13":{
  const h=["Week","Start","End","Opening","Receipts","Payments","Closing","Buffer gap"];
  metrics=[metric("Ending cash",m(o.closing)),metric("Lowest opening / weekly closing",m(o.low),o.minWeek?"Week "+o.minWeek:"Opening cash"),metric("Max gap vs buffer",m(o.maxBufferGap)),metric("Weeks below buffer",n(o.below)),metric("First week-end breach",o.firstBreach?"Week "+o.firstBreach:"None"),metric("Total projected receipts",m(o.inTotal)),metric("Total projected payments",m(o.outTotal))];
  note="Forecast only. Review weekly assumptions and cash receipt timing. Weekly closes do not reveal intraday or intraweek shortages. Negative projected cash is a funding gap, not a borrowing recommendation.";
  add("Weekly cash position",h,o.schedule.map(r=>[...r.slice(0,3),...r.slice(3).map(m)]));exp("13-week forecast",h,o.schedule.map(r=>[...r.slice(0,3),...r.slice(3).map(csvMoney)]));break;}
 }
 results(metrics,E(note)+tables.join("")+'<div class="tool-actions">'+exports.map((x,i)=>'<button type="button" class="button button-secondary button-small" id="demandExport'+i+'">EXPORT '+E(x.title.toUpperCase())+' CSV ↓</button>').join("")+"</div>");
 exports.forEach((x,i)=>$("#demandExport"+i)?.addEventListener("click",()=>u.download("fincrafthub-"+id+"-"+(i+1)+".csv",exportCSV(x.rows),"text/csv")));
}
function run(id,u){if(!calculations[id])return false;try{const values={};for(const key of defs[id].controls){const el=u.$("#"+key);if(!el||el.validity?.badInput)fail("Check the input fields.");values[key]=el.value;}display(id,calculations[id](values),u);}catch(error){u.results([u.metric("Result","—")],E(error?.message||"Check inputs"),"CHECK INPUTS");}return true;}
return {tools,config,run,calculations,parseCSV:csv,exportCSV};
});
