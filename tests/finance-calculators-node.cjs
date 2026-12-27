// Dependency-free regression checks of browser calculator entry points using a minimal DOM input/output harness.
// Run: node tests/finance-calculators-node.cjs
// These tests do not measure rendered CSS, real browser event handling, Supabase, or network access.
const fs=require("node:fs");
const path=require("node:path");
const assert=require("node:assert/strict");

function runSuite(source,assert) {
 const fields=new Map();
 function element(id){return {id,dataset:{},value:"",type:"",disabled:false,textContent:"",classList:{toggle(){},add(){},remove(){},contains(){return false}},setAttribute(){},removeAttribute(){},addEventListener(){}}}
 const set=(id,el)=>{fields.set(id,el);return el};
 const main=element("mainContent");
 Object.defineProperty(main,"innerHTML",{set(html){
   this.html=html;
   for(const [id] of fields)if(!["mainContent","crumbCurrent","globalSearch","themeToggle","sidebarToggle","toast"].includes(id))fields.delete(id);
   for(const tag of html.matchAll(/<(input|select|textarea|div|button)\b[^>]*\bid="([^"]+)"[^>]*>/g)){
    const e=set(tag[2],element(tag[2]));const typ=/\btype="([^"]*)"/.exec(tag[0]);const val=/\bvalue="([^"]*)"/.exec(tag[0]);
    e.type=typ?typ[1]:tag[1];e.value=val?val[1]:"";
    if(tag[1]==="textarea")e.value=html.slice(tag.index+tag[0].length).split("</textarea>",1)[0];
    if(tag[1]==="select"){const content=html.slice(tag.index+tag[0].length).split("</select>",1)[0], opts=[...content.matchAll(/<option value="([^"]+)"([^>]*)>/g)];e.value=(opts.find(x=>/\bselected\b/.test(x[2]))||opts[0]||[])[1]||""}
   }
 },get(){return this.html}});
 set("mainContent",main);for(const id of ["crumbCurrent","globalSearch","themeToggle","sidebarToggle","toast"])set(id,element(id));
 const storage={getItem(){return null},setItem(){}};
 const document={querySelector(s){return fields.get(s.slice(1))||null},querySelectorAll(s){return s==="#toolForm input[type='number']"?[...fields.values()].filter(x=>x.type==="number"):[]},body:element("body"),documentElement:{dataset:{}},addEventListener(){}};
 const window={addEventListener(){},FCH_APP_READY:false};
 Function("document","window","localStorage","setTimeout","clearTimeout",source)(document,window,storage,()=>0,()=>{});
 assert(window.FCH_APP_READY,"bundled browser app starts");
 function tool(id,values={}){
  window.FCH_APP.renderTool(id);
  for(const [k,v] of Object.entries(values)){assert(fields.has(k),id+" missing "+k);fields.get(k).value=String(v)}
  window.FCH_APP.calculate();
  const result=fields.get("toolResults").innerHTML;
  assert(result,id+" produced results");return result;
 }
 function value(html,name){const metric=[...html.matchAll(/<div class="result-metric"><small>(.*?)<\/small><strong>(.*?)<\/strong>/g)].find(m=>m[1]===name);assert(metric,"missing result "+name+"\n"+html);return metric[2]}
 function num(html,name,expected,tolerance=.011){const actual=Number(value(html,name).replace(/[₹,%\s]/g,"").replace(/(?:years|days|months|cr|x)$/,""));assert(Number.isFinite(actual)&&Math.abs(actual-expected)<tolerance,name+" expected "+expected+", got "+actual)}
 function check(html,pattern,msg){assert(pattern.test(html),msg||String(pattern))}
 function invalid(html){check(html,/CHECK (INPUTS|DATA)/);assert(fields.get("saveResult").disabled,"invalid result must not be savable")}
 const tests=[];
 const test=(name,fn)=>{fn();tests.push(name)};
 test("Break-even: quantity, contribution, exact sales, target and safety margin",()=>{const html=tool("break-even");num(html,"Break-even quantity",1250);num(html,"Break-even sales",625000);num(html,"Margin of safety",30.56);num(html,"Target-profit units",1750);num(html,"Contribution / unit",200)});
 test("Break-even: invalid contribution and missing field",()=>{invalid(tool("break-even",{price:300}));invalid(tool("break-even",{fixed:""}));invalid(tool("break-even",{actual:-1}))});
 test("DCF: constant cash flows perpetuity and equity bridge",()=>{const h=tool("dcf",{wacc:10,growth:0,cash:20,debt:30,shares:10,fcff0:100,fcff1:100,fcff2:100,fcff3:100,fcff4:100});num(h,"Enterprise value",1000);num(h,"Equity value",990);num(h,"Implied value / share",99);num(h,"PV forecast FCFF",379.08);num(h,"PV terminal value",620.92);invalid(tool("dcf",{wacc:5,growth:5}));invalid(tool("dcf",{growth:-110}))});
 test("Financial ratios: liquidity, margins, returns, leverage and zero denominators",()=>{const h=tool("ratios");num(h,"Current ratio",1.7);num(h,"Quick ratio",1.26);num(h,"Gross profit margin",40);num(h,"Net profit margin",10);num(h,"Return on assets",15);num(h,"Return on equity",30);num(h,"Debt / equity",.5);const z=tool("ratios",{currentLiab:0,equity:-100});assert(value(z,"Current ratio")==="—");assert(value(z,"Return on equity")==="—");num(z,"Net profit margin",10);invalid(tool("ratios",{inventory:10000000}))});
 test("Cost sheet: prime, works, production, sales and unit costs",()=>{const h=tool("cost-sheet");num(h,"Prime cost",630000);num(h,"Works cost",720000);num(h,"Cost of production",765000);num(h,"Cost of sales",800000);num(h,"Cost per unit",80);invalid(tool("cost-sheet",{units:0}))});
 test("Budget vs actual: net operating variance reconciles",()=>{const h=tool("budget-actual");num(h,"Budget operating result",400000);num(h,"Actual operating result",480000);num(h,"Operating variance",80000);num(h,"Favourable variances",165000);num(h,"Adverse variances",85000);invalid(tool("budget-actual",{bud0:""}))});
 test("NPV & IRR: exact ten percent single future inflow, zero and negative IRR",()=>{let h=tool("npv-irr",{investment:100,discount:10,cf0:110,cf1:0,cf2:0,cf3:0,cf4:0});num(h,"Net present value",0);assert(value(h,"Net present value")==="₹0.00","no negative zero NPV");check(h,/Break-even at displayed precision/);num(h,"Internal rate of return",10);num(h,"Simple payback",.91);h=tool("npv-irr",{investment:100,discount:0,cf0:100,cf1:0,cf2:0,cf3:0,cf4:0});num(h,"Internal rate of return",0);assert(value(h,"Internal rate of return")==="0.00%","no negative zero IRR");h=tool("npv-irr",{investment:100,discount:0,cf0:50,cf1:0,cf2:0,cf3:0,cf4:0});num(h,"Internal rate of return",-50);check(h,/Beyond forecast/)});
 test("NPV & IRR: non-conventional no misleading single root; payback 0",()=>{const h=tool("npv-irr",{investment:100,discount:10,cf0:230,cf1:-132,cf2:0,cf3:0,cf4:0});check(h,/Non-conventional; may be multiple/);const z=tool("npv-irr",{investment:0,discount:10});num(z,"Simple payback",0);invalid(tool("npv-irr",{discount:-100}))});
 test("Depreciation: SLM, WDV, long life and rejected beyond useful life",()=>{let h=tool("depreciation",{assetCost:1000,residual:100,life:3,depYear:3,depMethod:"slm"});num(h,"Depreciation charge",300);num(h,"Closing book value",100);num(h,"Total depreciation",900);h=tool("depreciation",{assetCost:1000,residual:100,life:10,depYear:2,depMethod:"wdv",wdvRate:20});num(h,"Depreciation charge",160);num(h,"Closing book value",640);num(h,"Total depreciation",360);h=tool("depreciation",{assetCost:5000,residual:1000,life:40,depYear:40});num(h,"Closing book value",1000);invalid(tool("depreciation",{life:5,depYear:6}));invalid(tool("depreciation",{life:2.5}));invalid(tool("depreciation",{residual:-100}))});
 test("EMI: no interest, one-month loan, fractional months invalid",()=>{let h=tool("emi",{principal:1200,rate:0,months:12});num(h,"Monthly EMI",100);num(h,"Total interest",0);h=tool("emi",{principal:1000,rate:12,months:1});num(h,"Monthly EMI",1010);num(h,"Total interest",10);invalid(tool("emi",{months:13.5}))});
 test("Material variance: price and usage reconcile",()=>{const h=tool("material-variance");num(h,"Material cost variance",-5360);num(h,"Price variance",-2160);num(h,"Usage variance",-3200);invalid(tool("material-variance",{sq:-1}))});
 test("Revenue forecast: five-year compounding and EBITDA",()=>{const h=tool("forecast",{baseRevenue:10000,growthRate:10,grossMargin:40,opexPercent:20,other:0});num(h,"Year 5 revenue",16105.10);num(h,"Year 5 EBITDA",3221.02);num(h,"Year 5 EBITDA margin",20);num(h,"Revenue CAGR",10);invalid(tool("forecast",{growthRate:-100}))});
 test("WACC / CAPM: rates and weights; invalid capital",()=>{const h=tool("wacc");num(h,"Cost of equity",13.6);num(h,"After-tax cost of debt",6.75);num(h,"Equity weight",70);num(h,"Debt weight",30);num(h,"WACC",11.55);invalid(tool("wacc",{debtValue:-1}))});
 test("Chart Studio: default metrics and signed bars",()=>{let h=tool("chart-maker");num(h,"Data points",4);num(h,"Total",616);num(h,"Average",154);num(h,"Highest",192);h=tool("chart-maker",{chartData:"A,-10\nB,10"});num(h,"Total",0);const bars=[...h.matchAll(/<rect[^>]+height="([\d.]+)" class="chart-bar"/g)].map(x=>Number(x[1]));assert(bars.length===2&&bars.every(n=>n>0),"both signed bars visible")});
 test("Chart Studio: CSV parsing, unsafe label escape and reject invalid rows",()=>{const h=tool("chart-maker",{chartData:'Category,Value\n"Revenue, net",2\n<img src=x onerror=alert(1)>,3'});num(h,"Data points",2);check(h,/&lt;img src=x onerror=alert\(1\)&gt;/);assert(!h.includes("<img src=x"),"HTML injection blocked");invalid(tool("chart-maker",{chartData:"A,1\nB,\nC,2"}))});
 const ts={tsRevenue:1000,tsGrowth:0,tsGrossMargin:50,tsOpex:20,tsTax:0,tsDso:0,tsDio:0,tsDpo:0,tsCapex:0,tsDep:0,tsDebtRate:0,tsRepay:0,tsPayout:0,tsCash:100,tsAR:0,tsInv:0,tsPPE:0,tsAP:0,tsDebt:0};
 test("Three-statement forecast: PAT, cash and balance sheet identity",()=>{const h=tool("three-statement",ts);num(h,"Year 5 revenue",1000);num(h,"Year 5 EBITDA",300);num(h,"Year 5 PAT",300);num(h,"Year 5 closing cash",1600);num(h,"Five-year total PAT",1500);check(h,/BALANCED \/ 5-YEAR MODEL/)});
 test("Three-statement forecast: financing gap disclosed",()=>{const h=tool("three-statement",{...ts,tsGrossMargin:20,tsOpex:50,tsCash:0});num(h,"Year 5 closing cash",-1500);check(h,/FINANCING GAP/);invalid(tool("three-statement",{tsTax:101}))});
 test("Working capital: DIO/DSO/DPO, cycle and net cash",()=>{const h=tool("working-capital",{wcRevenue:3650,wcCogs:3650,wcInventory:100,wcAR:200,wcAP:50,wcDays:365,wcCash:100,wcShortDebt:25});num(h,"Days inventory outstanding",10);num(h,"Days sales outstanding",20);num(h,"Days payables outstanding",5);num(h,"Cash conversion cycle",25);num(h,"Operating working capital",250);num(h,"Net cash / (debt)",75);invalid(tool("working-capital",{wcCogs:0}))});
 test("Scenario: nine cases, base/downside/upside, invalid negative sales",()=>{const h=tool("scenario");num(h,"Base-case revenue",112000000);num(h,"Base-case EBITDA",20160000);num(h,"Downside EBITDA",17440000);num(h,"Upside EBITDA",23000000);num(h,"EBITDA sensitivity range",5560000);invalid(tool("scenario",{scGrowth:-95,scGrowthStep:10}))});
 test("Trading comparables: peer medians, crore valuation, negative net debt permitted",()=>{const h=tool("comps",{compsData:"A,100,10,50,5,10\nB,200,20,100,10,20",compsTargetEBITDA:30,compsTargetRevenue:150,compsTargetPAT:20,compsTargetDebt:30});num(h,"Median EV / EBITDA",10);num(h,"Median EV / Sales",2);num(h,"Median P / E",18);num(h,"EV from EBITDA",300);num(h,"Equity value from P/E",360);check(h,/₹300\.00 cr/);invalid(tool("comps",{compsData:"A,100,10,50,5,10\nB,100,10,50,5,"}));invalid(tool("comps",{compsTargetPAT:-1}))});
 test("GST: inclusive amount and additional ad-valorem cess, intra/inter-state",()=>{let h=tool("gst",{gstAmount:120,gstRate:18,gstCess:2,gstMode:"inclusive",gstType:"intra"});num(h,"Taxable value",100);num(h,"GST amount",18);num(h,"CGST",9);num(h,"SGST",9);num(h,"Cess",2);num(h,"Invoice total",120);h=tool("gst",{gstAmount:100,gstRate:40,gstCess:0,gstMode:"exclusive",gstType:"inter"});num(h,"IGST",40);num(h,"Invoice total",140);invalid(tool("gst",{gstRate:-5}))});
 test("Inventory: FIFO and moving weighted average reconcile",()=>{let h=tool("inventory");num(h,"Closing inventory value",7200);num(h,"Cost of goods sold",15500);num(h,"Closing stock quantity",60);h=tool("inventory",{invMethod:"wa"});num(h,"Closing inventory value",6661.54);num(h,"Cost of goods sold",16038.46);num(h,"Opening + purchases",22700)});
 test("Inventory: reject oversell and second opening row; zero-cost units",()=>{invalid(tool("inventory",{invMovements:"OPEN,1,10\nSALE,2,"}));invalid(tool("inventory",{invMovements:"PURCHASE,1,10\nOPEN,1,10"}));let h=tool("inventory",{invMovements:"OPEN,1,0\nSALE,1,"});num(h,"Closing stock quantity",0);num(h,"Cost of goods sold",0);h=tool("inventory",{invMovements:"OPEN,0.1,10\nPURCHASE,0.2,20\nSALE,0.3,"});num(h,"Closing stock quantity",0);num(h,"Cost of goods sold",5)});
 test("Labour variance: rate, productive efficiency and idle time reconcile",()=>{const h=tool("labour-variance");num(h,"Labour cost variance",-17500);num(h,"Labour rate variance",-8500);num(h,"Labour efficiency variance",-5400);num(h,"Idle-time variance",-3600);invalid(tool("labour-variance",{labourIdle:900}))});
 test("MIS: growth, margins, cash, working capital and leverage",()=>{const h=tool("mis");num(h,"Revenue growth",14.29);num(h,"Revenue vs budget",2000000);num(h,"Gross profit margin",40);num(h,"EBITDA proxy",4600000);num(h,"PAT margin",8.06);num(h,"Current ratio",2.43);num(h,"Net working capital",6600000);num(h,"Net debt",6300000);num(h,"Debt / equity",.53);const z=tool("mis",{misPrevRevenue:0,misEquity:-1});assert(value(z,"Revenue growth")==="—");assert(value(z,"Debt / equity")==="—")});
 return tests;
}

const source=[0,1,2,3,4].map(i=>fs.readFileSync(path.join(__dirname,"..","fincraft-part-0"+i+".txt"),"utf8")).join("");
const names=runSuite(source,assert);
for(const name of names)console.log("PASS "+name);
console.log(names.length+" regression groups passed.");
