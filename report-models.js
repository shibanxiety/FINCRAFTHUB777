// Model reports use the unrounded ledger from each calculation, never the
// rounded figures displayed in the five-year preview.
(function(){
"use strict";
const defaults={INR:"IN",USD:"US",EUR:"DE",GBP:"GB",AED:"AE",SGD:"SG",JPY:"JP",AUD:"AU",CAD:"CA",CHF:"CH",HKD:"HK",BDT:"BD"};
const eu="AT BE BG HR CY EE FI FR DE GR IE IT LV LT LU MT NL PT SK SI ES".split(" ");
const other="AD MC SM VA ME XK LI EC SV PA TL FM MH PW ZW PR VI GU AS MP IO TC VG BQ BM GI GG IM JE FK SH KI NR TV BT".split(" ");
const names=new Intl.DisplayNames(["en"],{type:"region"});
const local={IN:"Indian AS",US:"US GAAP",GB:"FRS 102",SG:"SFRS(I)",JP:"Japanese GAAP",AU:"Australian Accounting Standards",CA:"Canadian ASPE",CH:"Swiss Code of Obligations",HK:"HKFRS",DE:"German HGB",FR:"French PCG",IE:"FRS 102",BD:"IFRS",AE:"IFRS"};
const frameworks=["IFRS","IFRS for SMEs","Ind AS","Indian AS","US GAAP","FRS 102","FRS 105","SFRS(I)","Singapore FRS","Japanese GAAP","Australian Accounting Standards","Canadian ASPE","Swiss Code of Obligations","Swiss GAAP FER","HKFRS","German HGB","French PCG","EU-adopted IFRS","Local GAAP","Public sector standards","Other"];
const entities=["Private company","Public company","Listed company","Sole proprietor","Partnership","LLP","Nonprofit","Bank","Insurer","Non-bank financial company","Government entity","Other"];
function select(label,values,selected){
 const field=document.createElement("label"),node=document.createElement("select");field.append(label,node);
 for(const [key,text] of values)node.add(new Option(text,key,false,key===selected));
 return [field,node]
}
function options(code){
 const box=document.createElement("div");box.className="report-settings";
 const countries=[...new Set([...Object.values(defaults),...eu,...other])].map(k=>[k,names.of(k)]).sort((a,b)=>a[1].localeCompare(b[1]));
 countries.push(["ZZ","Other jurisdiction"]);
 const [a,country]=select("Reporting jurisdiction",countries,defaults[code]||"IN");
 const [b,entity]=select("Entity type",entities.map(v=>[v,v]),entities[0]);
 const [c,standard]=select("Reporting framework",frameworks.map(v=>[v,v]),"IFRS");
 const date=document.createElement("input");date.type="date";date.required=true;
 const d=document.createElement("label");d.append("Reporting year-end",date);
 const custom=document.createElement("input");custom.placeholder="Specify other selections";custom.maxLength=160;custom.setAttribute("aria-label","Other jurisdiction, entity or framework");
 const note=document.createElement("p");note.className="report-disclaimer";
 const update=()=>{
  custom.hidden=country.value!=="ZZ"&&entity.value!=="Other"&&standard.value!=="Other";
  custom.required=!custom.hidden;
  note.textContent="Preparation worksheet only. Confirm the framework, filing rules and required disclosures for this entity and period. No currency conversion.";
 };
 const choose=()=>{standard.value=local[country.value]||(eu.includes(country.value)?"Local GAAP":"IFRS");update()};
 country.onchange=choose;standard.onchange=entity.onchange=update;choose();
 box.append(a,b,c,d,custom,note);
 return {box,read(){
  if(!date.reportValidity()||(!custom.hidden&&!custom.reportValidity()))return null;
  return {country:country.value,place:country.selectedOptions[0].text,entity:entity.value,standard:standard.value,end:date.value,detail:custom.hidden?"":custom.value}
 }};
}
function build(id,opt,data,number){
 const {country:k,entity,standard,end}=opt;
 const india=k==="IN"&&["Indian AS","Ind AS"].includes(standard);
 const div1=india&&standard==="Indian AS";
 const us=k==="US"&&standard==="US GAAP",uk=["GB","IE"].includes(k)&&/^FRS/.test(standard);
 const euLocal=eu.includes(k)&&["Local GAAP","German HGB","French PCG"].includes(standard);
 const liquid=us||["CA","JP","CH"].includes(k);
 const pl=us?"Income statement":india?"Statement of profit and loss":uk||euLocal?"Profit and loss account":k==="JP"?"Statement of income":"Statement of profit or loss";
 const pos=india||us||uk||euLocal||liquid?"Balance sheet":"Statement of financial position";
 const layout=india?(id==="cost-sheet"?"Indian cost elements":div1?"Schedule III Division I grouping":"Schedule III Division II grouping"):us?"US operating company":uk?"UK and Irish trading company":euLocal?"EU horizontal working layout":"General operating company";
 const sections=[],review=[
 ["Layout",layout+" · condensed management data only. Local recognition, measurement and mandatory line items require review."],
 ["Use","Preparation worksheet only. Not a statutory form, certification or filing. Reconcile to books and confirm applicable law and effective standards."],
 ["Reporting basis",opt.place+" · "+entity+" · "+standard+" · "+end+(opt.detail?" · "+opt.detail:"")],
 ["Entity review","Verify legal name, registration, size thresholds, applicable exemptions, period dates, authorisation and signatures."],
 ["Local review",({IN:"Confirm Schedule III division, sector and cost record or audit applicability.",GB:"Confirm Companies Act size regime and filing format.",US:"Check state and federal requirements, including SEC scope for registrants.",CA:"Review GIFI classification separately where required.",SG:"Check ACRA taxonomy, XBRL scope and exemptions.",JP:"Confirm statutory and securities reporting bases.",CH:"Review applicable Code of Obligations disclosures.",AU:"Confirm reporting tier and ASIC obligations.",HK:"Review Companies Ordinance disclosures.",AE:"Confirm mainland or free-zone regulator.",BD:"Check FRC and applicable sector requirements."})[k]||(eu.includes(k)?"Confirm national implementation, local chart of accounts and digital filing taxonomy.":"Verify local filing rules, language and prescribed templates.")],
 ["Framework","Selections record the requested basis. No eligibility check, GAAP conversion or local filing validation has been performed."]
 ];
 if(/Bank|Insurer|financial company|Nonprofit|Government/.test(entity))review.push(["Sector","Specialised statements and regulatory schedules are outside this operating-company model."]);
 if(id==="cost-sheet"){
  const x=data,advanced=x.advanced;
  const rows=[];
  function line(label,v){rows.push([label,number(v)])}
  if(advanced){
   line("Opening raw materials",x.rmo);line("Net purchases",x.pur);line("Less closing raw materials",-x.rmc)
  }
  line("Direct materials consumed",x.mat);line(us?"Direct labor":"Direct labour",x.lab);line("Direct expenses",x.exp);
  line(us?"Direct cost subtotal":"Prime cost",x.prime);
  line(us?"Manufacturing overhead":"Factory overhead",x.fo);
  if(advanced){line("Opening work in progress",x.wo);line("Less closing work in progress",-x.wc)}
  line(us?"Cost of goods manufactured before administration":india?"Works cost":"Factory cost after work in progress",x.works);
  if(us||uk||euLocal){
   line("Manufacturing cost of sales before administration",x.works+(advanced?x.fgo-x.fgc:0));
   if(advanced)line("Gross profit before administration",x.rev-x.works-x.fgo+x.fgc);
  }
  line("Administration allocated by model",x.ad);line("Cost of production",x.production);
  if(advanced){line("Opening finished goods",x.fgo);line("Less closing finished goods",-x.fgc);line("Cost of goods sold",x.cogs)}
  line("Selling and distribution",x.se);line("Full cost of sales",x.salesCost);
  if(advanced){line(uk?"Turnover":"Revenue",x.rev);line("Operating profit",x.profit)}
  sections.push({title:india?"Statement of cost":us?"Manufacturing cost schedule":uk?"Production and sales costs":"Production cost schedule",head:["Cost element","Amount"],rows});
  review.push(["Cost basis","Verify product, plant, unit of measure, normal capacity, abnormal costs, inventory movements and overhead allocations. Separate selling expenses and non-production administration from inventory valuation."],["Unit basis",advanced?"Production cost per unit uses output. Sales cost per unit uses units sold.":"Simple mode excludes stock movements and uses one quantity for unit costs."]);
 }else{
  const a=data;
  const head=["Particulars",...a.map((_,i)=>a.length===1?end:"Forecast Y"+(i+1)+" · "+(Number(end.slice(0,4))+i+1))];
  const add=(title,items)=>sections.push({title,head,rows:items.map(([label,fn])=>[label,...a.map(x=>number(fn(x)))])});
  const assets=[[us?"Cash":"Cash and cash equivalents",x=>x.ncash],[us?"Accounts receivable":uk?"Debtors":"Trade receivables",x=>x.nar],[uk?"Stocks":"Inventories",x=>x.ninv]];
  const fixed=[uk?"Tangible fixed assets":"Property, plant and equipment",x=>x.nppe];
  const eq=[india&&standard==="Indian AS"?"Shareholders’ funds":us?"Stockholders’ equity":"Equity",x=>x.nequity];
  const pay=[us?"Accounts payable":uk?"Trade creditors":"Trade payables",x=>x.nap],debt=["Borrowings · maturity unallocated",x=>x.ndebt];
  const assetRows=[...(liquid?[...assets,fixed]:[fixed,...assets.reverse()]),["Total assets",x=>x.ncash+x.nar+x.ninv+x.nppe]];
  const funding=[...(india||euLocal?[eq,debt,pay]:[pay,debt,eq]),[india?"Total equity and liabilities":"Total liabilities and equity",x=>x.nap+x.ndebt+x.nequity]];
  add(pos,[...(div1?[...funding,...assetRows]:[...assetRows,...funding]),["Balance difference",x=>x.check]]);
  add(pl,[[uk?"Turnover":us?"Net sales":india?"Revenue from operations":"Revenue",x=>x.revenue],["Cost of sales",x=>-x.cogs],["Gross profit",x=>x.revenue-x.cogs],["Cash operating expenses",x=>-x.opex],["Depreciation",x=>-x.dep],["Operating profit",x=>x.ebit],[us?"Interest expense":"Finance costs",x=>-x.interest],["Profit before tax",x=>x.ebit-x.interest],["Income tax expense",x=>-x.tax],[us?"Net income":"Profit for the period",x=>x.ni]]);
  add("Statement of cash flows",[["Opening cash",x=>x.cash],["Profit for the period",x=>x.ni],["Depreciation",x=>x.dep],["Working capital movement",x=>-x.delta],["Operating activities",x=>x.cfo],["Investing activities · capital spend",x=>-x.capex],["Debt proceeds",x=>x.draw],["Principal repaid",x=>-x.principal],["Dividends paid",x=>-x.dividend],["Financing activities",x=>x.draw-x.principal-x.dividend],["Net change in cash",x=>x.ncash-x.cash],["Closing cash",x=>x.ncash]]);
  review.push(["Period",a.length===5?"Five forecasts from the selected base year-end. No historical statements supplied.":"One model period ending on the selected date. Confirm all amounts against actual ledger data."],["Missing schedules","Comparatives, other comprehensive income, changes in equity, notes, policies, debt maturities, tax details and required local schedules are not supplied."],["Classification","Interest is included in operations and dividends in financing. Review local classification, negative cash and funding gaps."]);
 }
 sections.push({title:"Filing review",head:["Check","Outstanding work"],rows:review});
 return sections;
}
window.FCH_MODELS={options,build};
})();
