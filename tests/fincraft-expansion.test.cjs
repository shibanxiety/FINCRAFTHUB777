const assert = require("node:assert/strict");
const {test} = require("node:test");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const api = require("../fincraft-expansion.js");

function unitSuite(a,api) {
  let tests=0;
  const check=(actual,expected,tolerance=1e-8)=>{a.ok(Math.abs(actual-expected)<=tolerance,`Expected ${expected}, got ${actual}`);tests++};
  const fail=(fn,pattern)=>{a.throws(fn,pattern);tests++};
  const eq=(x,y)=>{a.equal(x,y);tests++};
  const bank=api.calculations["bank-reconciliation"], br={brStatement:10000,brTransit:2000,brOutstanding:1500,brBankError:0,brBook:10300,brCredit:300,brDebit:100,brBookError:0};
  const b=bank(br);eq(b.reconciled,true);check(b.bankAdj,10500);check(b.bookAdj,10500);check(b.bookAdjustment,200);check(b.bankAdjustment,500);
  const b2=bank({...br,brBook:10298.75});eq(b2.reconciled,false);check(b2.difference,1.25);
  const b3=bank({...br,brStatement:-500,brTransit:100,brOutstanding:200,brBook:-600,brCredit:0,brDebit:0});eq(b3.reconciled,true);check(b3.bankAdj,-600);
  const b4=bank({...br,brStatement:0.1,brTransit:0.2,brOutstanding:0,brBook:0.3,brCredit:0,brDebit:0});eq(b4.reconciled,true);eq(b4.difference,0);
  fail(()=>bank({...br,brTransit:-1}),/cannot be negative/);
  fail(()=>bank({...br,brBook:1.001}),/two decimal places/);
  const dp={dpSales:1000000,dpProfit:120000,dpAssetsOpen:800000,dpAssetsClose:1200000,dpEquityOpen:400000,dpEquityClose:600000};
  const d=api.calculations["dupont-roe"](dp);
  check(d.assets,1000000);check(d.equity,500000);check(d.margin,12);check(d.turnover,1);check(d.leverage,2);check(d.roa,12);check(d.roe,24);
  check(api.calculations["dupont-roe"]({...dp,dpProfit:-120000}).roe,-24);
  fail(()=>api.calculations["dupont-roe"]({...dp,dpSales:0}),/greater than zero/);
  fail(()=>api.calculations["dupont-roe"]({...dp,dpEquityOpen:0,dpEquityClose:0}),/Average equity/);
  const cg=api.calculations["cagr"];
  check(cg({cgStart:100,cgEnd:121,cgYears:2}).annual,10);check(cg({cgStart:100,cgEnd:121,cgYears:2}).total,21);
  check(cg({cgStart:100,cgEnd:0,cgYears:5}).annual,-100);
  check(cg({cgStart:100,cgEnd:64,cgYears:2}).annual,-20);
  check(cg({cgStart:100,cgEnd:110,cgYears:0.5}).annual,21);
  check(cg({cgStart:100,cgEnd:100,cgYears:2}).annual,0);
  fail(()=>cg({cgStart:0,cgEnd:121,cgYears:2}),/greater than zero/);fail(()=>cg({cgStart:100,cgEnd:-1,cgYears:2}),/cannot be negative/);fail(()=>cg({cgStart:100,cgEnd:121,cgYears:0}),/greater than zero/);
  const eo=api.calculations["eoq"], ev={eoqDemand:10000,eoqOrder:200,eoqHold:4,eoqDays:250,eoqLead:5,eoqSafety:100}, e=eo(ev);
  check(e.quantity,1000);check(e.orders,10);check(e.daysBetween,25);check(e.average,600);check(e.ordering,2000);check(e.holding,2400);check(e.total,4400);check(e.reorder,300);
  check(eo({...ev,eoqSafety:0}).holding,2000);
  fail(()=>eo({...ev,eoqHold:0}),/greater than zero/);fail(()=>eo({...ev,eoqDays:1.5}),/whole number/);fail(()=>eo({...ev,eoqDays:367}),/whole number/);
  const cf=api.calculations["cash-flow-indirect"], cv={cfIndPat:200000,cfIndDA:50000,cfIndOther:10000,cfIndNonop:-5000,cfIndAssets:20000,cfIndLiab:15000,cfIndInvestIn:30000,cfIndInvestOut:100000,cfIndFinanceIn:50000,cfIndFinanceOut:20000,cfIndOpening:80000,cfIndFx:-1000,cfIndClosing:289000}, c=cf(cv);
  check(c.operating,250000);check(c.investing,-70000);check(c.financing,30000);check(c.netFlows,210000);check(c.cashChange,209000);check(c.expectedClosing,289000);eq(c.reconciled,true);
  check(cf({...cv,cfIndClosing:288999.99}).difference,0.01);
  const c2=cf({...cv,cfIndAssets:-20000,cfIndLiab:-15000});check(c2.operating,260000);
  fail(()=>cf({...cv,cfIndFinanceIn:-1}),/cannot be negative/);fail(()=>cf({...cv,cfIndOther:Infinity}),/finite number/);
  eq(api.tools.length,5);
  for(const t of api.tools){
    const id=t[0], controls={};let seen;
    const config=api.config(id,{field:(key,label,v)=>{controls["#"+key]={value:String(v)};return "<input id='"+key+"'>"}, section:h=>h});
    a.ok(config?.m&&config.f.includes("Illustrative inputs"));tests++;
    const ui={$:key=>controls[key],metric:(l,v,s)=>({l,v,s}),results:(metrics,note,meta)=>seen={metrics,note,meta},F:n=>n.toFixed(2),M:n=>"₹"+n.toFixed(2)};
    eq(api.run(id,ui),true);a.ok(seen.metrics.length>1);tests++;
    const key=Object.keys(controls)[0];controls[key].value="";api.run(id,ui);eq(seen.meta,"CHECK INPUTS");
    controls[key].value="Infinity";api.run(id,ui);eq(seen.meta,"CHECK INPUTS");
  }
  eq(api.config("break-even",{}),null); eq(api.run("break-even",{}),false);
  return tests;
}

function integrationSuite(a,source,execute) {
  let tests=0;
  const eq=(x,y)=>{a.equal(x,y);tests++}, ok=(v,m)=>{a.ok(v,m);tests++};
  const events={}, docEvents={}, store=new Map(), dom={}, dynamicIds=new Set();
  function element(id,value=""){
    const attr={}, classes=new Set(), handlers={};
    return {id,value,dataset:{},validity:{badInput:false},handlers, textContent:"",
      classList:{toggle:(k,f)=>{const x=typeof f==="boolean"?f:!classes.has(k);x?classes.add(k):classes.delete(k);return x},add:k=>classes.add(k),remove:k=>classes.delete(k),contains:k=>classes.has(k)},
      addEventListener:(event,fn)=>handlers[event]=fn, setAttribute:(k,v)=>attr[k]=v, removeAttribute:k=>delete attr[k], getAttribute:k=>attr[k]??null,
      focus(){this.focused=true;handlers.focus?.({target:this})},
      innerHTML:"",querySelector:()=>null};
  }
  for(const id of ["mainContent","toast","crumbCurrent","globalSearch","themeToggle","sidebarToggle","mobileScrim","fchCurrency","globalSearchPanel","globalSearchClear","globalSearchResults","globalSearchStatus","globalSearchAll"])dom[id]=element(id);
  dom.globalSearchPanel.hidden=true;dom.globalSearchClear.hidden=true;
  const dimensions={Accounting:6,Costing:4,"FP&A":5,Valuation:4,"Data Studio":1};
  const navs=Object.entries(dimensions).map(([category,count])=>{
    const x=element(category);x.dataset.category=category;x.badge={textContent:String(count).padStart(2,"0")};x.querySelector=s=>s==="b"?x.badge:null;return x
  });
  for(const page of ["overview","tools","saved","calendar"]){const x=element(page);x.dataset.page=page;navs.push(x)}
  const main=dom.mainContent;let mainHTML="";
  let modeIds=new Set(),modeButtons=[];
  function parseMarkup(html,modeOnly=false){
    for(const m of html.matchAll(/<[^>]*\bid="([^"]+)"[^>]*>/g)){
      const id=m[1], tag=m[0], val=tag.match(/\bvalue="([^"]*)"/)?.[1]??"";
      dom[id]=element(id,val);dynamicIds.add(id);
      const ctl=tag.match(/^<(input|select|textarea)\b/i);
      if(ctl){dom[id].tagName=ctl[1].toUpperCase();dom[id].type=tag.match(/\btype="([^"]+)"/)?.[1]||"text";if(id!=="fchMethodMode")modeIds.add(id);}
      if(ctl?.[1]==="select"){const content=html.slice(m.index+tag.length,html.indexOf("</select>",m.index));dom[id].options=Array.from(content.matchAll(/<option value="([^"]+)"/g),m=>({value:m[1]}));dom[id].value=dom[id].options[0]?.value||"";}
      if(ctl?.[1]==="textarea"){dom[id].value=html.slice(m.index+tag.length,html.indexOf("</textarea>",m.index));}
      if(id==="toolResults"){Object.defineProperty(dom[id],"innerText",{get(){return this.innerHTML.replace(/<[^>]*>/g," ")}});}
      if(id==="fchMethodFields"){let panelHTML="";Object.defineProperty(dom[id],"innerHTML",{get:()=>panelHTML,set:markup=>{for(const x of modeIds){delete dom[x];dynamicIds.delete(x)}modeIds.clear();panelHTML=markup;parseMarkup(markup,true)}})}
    }
    if(!modeOnly)modeButtons=Array.from(html.matchAll(/<button[^>]+data-method-mode="([^"]+)"/g),m=>{const b=element("mode-"+m[1]);b.dataset.methodMode=m[1];return b});
  }
  Object.defineProperty(main,"innerHTML",{get:()=>mainHTML,set:html=>{
    mainHTML=html;for(const id of dynamicIds)delete dom[id];dynamicIds.clear();modeIds.clear();modeButtons=[];parseMarkup(html);
  }});
  const document={
    querySelector:s=>{
      if(s==="#toolResults .result-metric strong"){const match=dom.toolResults?.innerHTML.match(/class="result-metric[^"]*"[^>]*>.*?<strong[^>]*>(.*?)<\/strong>/s);return match?{textContent:match[1]}:null}
      if(s==="#toolResults .result-note"){const match=dom.toolResults?.innerHTML.match(/class="result-note"[^>]*>(.*)/s);return match?{textContent:match[1].replace(/<[^>]*>/g," ")}:null}
      return dom[s.replace(/^#/,"")]??null;
    },
    querySelectorAll:s=>s===".category-nav [data-category]"?navs.filter(x=>x.dataset.category):s===".nav-item"?navs:s==="#toolForm [data-method-mode]"?modeButtons:s==="#toolForm input,#toolForm select,#toolForm textarea"?Object.values(dom).filter(x=>dynamicIds.has(x.id)&&["INPUT","SELECT","TEXTAREA"].includes(x.tagName)):s==="#toolForm input[type='number']"?Object.values(dom).filter(x=>dynamicIds.has(x.id)&&x.type==="number"):[],
    addEventListener:(event,fn)=>docEvents[event]=fn,body:element("body"),documentElement:{dataset:{}}
  };
  const window={addEventListener:(event,fn)=>events[event]=fn};
  const localStorage={getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)};
  const legacy=JSON.stringify([{id:"legacy-private",toolId:"ratios",title:"Legacy private fixture",category:"Accounting",date:"01 JAN 2026",summary:"Should not surface automatically"}]);
  store.set("fch-saved-v1",legacy);
  execute(source,{document,window,localStorage,setTimeout:()=>0,clearTimeout:()=>{}});
  const app=window.FCH_APP;
  eq(window.FCH_APP_READY,true);ok(app&&typeof app.calculate==="function");
  const extra=[window.FCH_DEMAND,window.FCH_FORMULA].flatMap(m=>m?.tools||[]),total=25+extra.length,accounting=9+extra.filter(t=>t[2]==="Accounting").length;
  ok(main.innerHTML.includes("ALL "+total+" TOOLS"));ok(main.innerHTML.includes(total+" TOOLS / 5 WORKBENCHES"));ok(dom.recentWork.innerHTML.includes("No saved calculations yet."));
  eq(navs.find(x=>x.dataset.category==="Accounting").badge.textContent,String(accounting).padStart(2,"0"));
  eq(navs.find(x=>x.dataset.category==="Costing").badge.textContent,"05");
  eq(navs.find(x=>x.dataset.category==="Valuation").badge.textContent,"05");
  eq(navs.find(x=>x.dataset.page==="overview").getAttribute("aria-current"),"page");
  app.openPage("tools"); ok(main.innerHTML.includes(total+" TOTAL MODULES")); ok(main.innerHTML.includes(total+" RESULTS"));
  if(window.FCH_ADVANCED){ok(main.innerHTML.includes("Simple · Advanced"));}
  if(window.FCH_FORMULA){ok(main.innerHTML.includes('data-tool-id="custom-formula"'));ok(main.innerHTML.includes("Sign-in required"));}
  for(const id of ["bank-reconciliation","dupont-roe","cagr","eoq","cash-flow-indirect"]){ok(main.innerHTML.includes('data-tool-id="'+id+'"'),"Missing card "+id)}
  eq(navs.find(x=>x.dataset.page==="overview").getAttribute("aria-current"),null);
  eq(navs.find(x=>x.dataset.page==="tools").getAttribute("aria-current"),"page");
  // Header is the only search surface, and unfiltered directory groups tools into workbenches.
  ok(!main.innerHTML.includes("directorySearch"));ok(main.innerHTML.includes("directory-category-section"));
  events.keydown({metaKey:false,ctrlKey:true,key:"k",preventDefault(){}});
  ok(dom.globalSearch.focused);dom.globalSearch.value="du";dom.globalSearch.handlers.input({target:dom.globalSearch});ok(dom.directoryGrid.innerHTML.includes("DuPont ROE Analysis"));dom.globalSearch.value="DuPont";dom.globalSearch.handlers.input({target:dom.globalSearch});
  eq(dom.directoryCount.textContent,"1 RESULTS");ok(dom.directoryGrid.innerHTML.includes('data-tool-id="dupont-roe"'));ok(!dom.directoryGrid.innerHTML.includes('data-tool-id="bank-reconciliation"'));
  const key=(key)=>dom.globalSearch.handlers.keydown({key,preventDefault(){},stopPropagation(){}});
  key("Escape");eq(dom.globalSearch.value,"");eq(dom.directoryCount.textContent,total+" RESULTS");
  const clickData=(selector,dataset)=>docEvents.click({preventDefault(){},target:{id:"",closest:s=>s===selector?{dataset}:null}});
  clickData("[data-category]",{category:"Accounting"});
  ok(main.innerHTML.includes(accounting+" RESULTS"));ok(main.innerHTML.includes('data-tool-id="bank-reconciliation"'));ok(!main.innerHTML.includes('data-tool-id="eoq"'));
  eq(navs.find(x=>x.dataset.category==="Accounting").getAttribute("aria-current"),"page");eq(navs.find(x=>x.dataset.page==="tools").getAttribute("aria-current"),null);
  dom.globalSearch.value="bank rec";dom.globalSearch.handlers.input();eq(dom.directoryCount.textContent,"2 RESULTS");ok(dom.directoryGrid.innerHTML.indexOf("Bank Reconciliation")<dom.directoryGrid.innerHTML.indexOf("CSV Reconciliation"));
  dom.globalSearch.value="IRR";dom.globalSearch.handlers.input();eq(dom.directoryCount.textContent,"0 RESULTS");ok(dom.directoryGrid.innerHTML.includes("Search all categories"));
  clickData("[data-filter]",{filter:"All"});ok(main.innerHTML.includes("NPV &amp; IRR"));eq(dom.globalSearch.value,"IRR");
  dom.globalSearch.value="break even";dom.globalSearch.handlers.input();eq(dom.directoryCount.textContent,"1 RESULTS");ok(dom.directoryGrid.innerHTML.includes("Break-even Analysis"));
  key("Enter");ok(main.innerHTML.includes("Break-even Analysis"));ok(!dom.directoryGrid);eq(dom.globalSearch.value,"");
  dom.fixed.value="123456";app.calculate();const resultBefore=dom.toolResults.innerHTML;
  events.keydown({metaKey:true,ctrlKey:false,key:"k",preventDefault(){}});eq(dom.fixed.value,"123456");eq(dom.toolResults.innerHTML,resultBefore);
  dom.globalSearch.value="bank reconciliation";dom.globalSearch.handlers.input();eq(dom.globalSearchPanel.hidden,false);ok(dom.globalSearchResults.innerHTML.includes("Bank Reconciliation"));eq(dom.fixed.value,"123456");eq(dom.toolResults.innerHTML,resultBefore);
  key("Escape");eq(dom.globalSearchPanel.hidden,true);eq(dom.globalSearch.value,"");eq(dom.fixed.value,"123456");eq(dom.toolResults.innerHTML,resultBefore);
  dom.globalSearch.value="BRS";dom.globalSearch.handlers.input();ok(dom.globalSearchResults.innerHTML.includes("Bank Reconciliation"));key("ArrowDown");eq(dom.globalSearch.getAttribute("aria-activedescendant"),"search-option-0");key("Enter");ok(main.innerHTML.includes("Bank Reconciliation"));eq(dom.globalSearchPanel.hidden,true);
  clickData("[data-back]",{});eq(dom.globalSearch.value,"BRS");ok(main.innerHTML.includes("1 RESULTS"));ok(main.innerHTML.includes("Bank Reconciliation"));
  key("Escape");eq(dom.directoryCount.textContent,total+" RESULTS");
  dom.globalSearch.value="<script>alert(1)</script>";dom.globalSearch.handlers.input();eq(dom.directoryCount.textContent,"0 RESULTS");ok(!dom.directoryGrid.innerHTML.includes("<script>"));key("Escape");
  const runPending=()=>{eq(dom.toolResults.dataset.resultState,"pending");ok(dom.toolResults.innerHTML.includes("XXX"));ok(dom.saveResult.disabled);app.calculate()};
  // Old tool dispatch continues to render and calculate.
  app.renderTool("break-even");runPending();ok(dom.toolResults.innerHTML.includes("Break-even quantity"));if(window.FCH_ADVANCED){eq(dom.fchMethodMode.value,"basic");ok(main.innerHTML.includes("Calculation method"));}
  // New tool dispatch, explicit recalculation, bad input, reset and save/reopen.
  app.renderTool("bank-reconciliation");runPending();
  ok(dom.toolResults.innerHTML.includes("RECONCILED"));ok(dom.toolResults.innerHTML.includes("10,500.00"));
  dom.brBook.value="10298.75";dom.toolForm.handlers.input();runPending();ok(dom.toolResults.innerHTML.includes("REVIEW DIFFERENCE"));ok(dom.toolResults.innerHTML.includes("1.25"));
  dom.brBook.value="";app.calculate();ok(dom.toolResults.innerHTML.includes("CHECK INPUTS"));
  dom.resetTool.handlers.click();runPending();ok(dom.toolResults.innerHTML.includes("RECONCILED"));
  dom.brBook.value="10298.75"; app.calculate();
  dom.saveResult.handlers.click();
  const saved=JSON.parse(store.get("fch-saved-v2:guest"));
  eq(saved[0].toolId,"bank-reconciliation");eq(saved[0].title,"Bank Reconciliation");eq(saved[0].inputData.brBook,"10298.75");ok(saved[0].outputData.text.includes("1.25"));
  app.openPage("overview");ok(dom.recentWork.innerHTML.includes("Bank Reconciliation"));app.openPage("saved");ok(main.innerHTML.includes("Bank Reconciliation"));
  clickData("[data-open-saved]",{openSaved:saved[0].id});ok(main.innerHTML.includes("Bank Reconciliation"));eq(dom.brBook.value,"10298.75");runPending();ok(dom.toolResults.innerHTML.includes("REVIEW DIFFERENCE"));ok(dom.toolResults.innerHTML.includes("1.25"));
  // Reject snapshots with unknown fields, without writing arbitrary document IDs.
  store.set("fch-saved-v2:guest",JSON.stringify([{...saved[0],inputData:{...saved[0].inputData,globalSearch:"do not touch"}}]));
  const searchBefore=dom.globalSearch.value;
  app.openPage("saved");clickData("[data-open-saved]",{openSaved:saved[0].id});eq(dom.globalSearch.value,searchBefore);eq(dom.brBook.value,"10300");ok(dom.toast.textContent.includes("unavailable or outdated"));
  store.set("fch-saved-v2:guest",JSON.stringify(saved));
  app.renderTool("chart-maker");dom.chartTitle.value="Test custom chart";dom.chartData.value="Alpha,5\nBeta,7";dom.chartType.value="line";app.calculate();dom.saveResult.handlers.click();
  const chartSaved=JSON.parse(store.get("fch-saved-v2:guest"))[0];
  eq(chartSaved.inputData.chartTitle,"Test custom chart");eq(chartSaved.inputData.chartData,"Alpha,5\nBeta,7");eq(chartSaved.inputData.chartType,"line");ok(chartSaved.outputData.text.includes("Test custom chart"));
  app.openPage("saved");clickData("[data-open-saved]",{openSaved:chartSaved.id});eq(dom.chartTitle.value,"Test custom chart");eq(dom.chartData.value,"Alpha,5\nBeta,7");eq(dom.chartType.value,"line");runPending();ok(dom.toolResults.innerHTML.includes("chart-line-path"));
  store.set("fch-saved-v2:guest",JSON.stringify(saved));
  for(const [id,expected] of [["dupont-roe","24.00%"],["cagr","10.00%"],["eoq","1,000.00"],["cash-flow-indirect","2,89,000.00"]]){app.renderTool(id);runPending();ok(dom.toolResults.innerHTML.includes(expected),"Missing result: "+id+" "+dom.toolResults.innerHTML)}
  // Demand-led tools run through the very same dispatcher and form shell.
  if(window.FCH_DEMAND){
    for(const [id,expected] of [["invoice-aging","13,000.00"],["csv-exception-review","Duplicate references"],["prepaid-rollforward","1,000.00"],["cash-forecast-13","500.00"]]){app.renderTool(id);runPending();ok(dom.toolResults.innerHTML.includes(expected),"Missing demand tool result "+id);}
    app.renderTool("invoice-aging");dom.daRows.value="A,X,2026-12-30,42.00";app.calculate();ok(dom.toolResults.innerHTML.includes("42.00"));dom.daRows.value="A,X,2026-02-30,42.00";app.calculate();ok(dom.toolResults.innerHTML.includes("CHECK INPUTS"));
  }
  if(window.FCH_CURRENCY){
    app.renderTool("break-even");dom.fixed.value="123456";app.calculate();
    dom.fchCurrency.value="USD";dom.fchCurrency.handlers.change();eq(dom.fixed.value,"123456");eq(dom.fchCurrency.value,"USD");runPending();ok(dom.toolResults.innerHTML.includes("$308,640.00"));eq(store.get("fch-currency-denomination-v1"),"USD");
    if(window.FCH_ADVANCED){modeButtons.find(b=>b.dataset.methodMode==="advanced").handlers.click();dom.advFixed.value="222222";app.calculate();dom.fchCurrency.value="GBP";dom.fchCurrency.handlers.change();eq(dom.advFixed.value,"222222");eq(dom.fchMethodMode.value,"advanced");runPending();ok(dom.toolResults.innerHTML.includes("£"));modeButtons.find(b=>b.dataset.methodMode==="basic").handlers.click();eq(dom.fixed.value,"123456");}
    app.renderTool("gst");runPending();eq(dom.fchCurrency.value,"INR");eq(dom.fchCurrency.disabled,true);ok(dom.toolResults.innerHTML.includes("₹"));
    app.renderTool("ratios");eq(dom.fchCurrency.disabled,false);ok(!dom.toolResults.innerHTML.includes("£"));ok(!dom.toolResults.innerHTML.includes("$"));
    app.renderTool("chart-maker");dom.chartTitle.value="₹ custom label";dom.chartData.value="INR,5\n£,7";app.calculate();ok(dom.toolResults.innerHTML.includes("₹ custom label"));ok(dom.toolResults.innerHTML.includes("12.00"));dom.chartUnit.value="money";app.calculate();ok(dom.toolResults.innerHTML.includes("£12.00"));ok(dom.toolResults.innerHTML.includes("₹ custom label"));
    dom.fchCurrency.value="EUR";dom.fchCurrency.handlers.change();eq(dom.chartTitle.value,"₹ custom label");eq(dom.chartData.value,"INR,5\n£,7");runPending();ok(dom.toolResults.innerHTML.includes("€12.00"));
    dom.saveResult.handlers.click();const currencySave=JSON.parse(store.get("fch-saved-v2:guest"))[0];eq(currencySave.outputData.currency,"EUR");
    dom.fchCurrency.value="CAD";dom.fchCurrency.handlers.change();app.openPage("saved");clickData("[data-open-saved]",{openSaved:currencySave.id});eq(dom.fchCurrency.value,"EUR");eq(dom.chartTitle.value,"₹ custom label");runPending();ok(dom.toolResults.innerHTML.includes("€12.00"));eq(store.get("fch-currency-denomination-v1"),"CAD");
    // Legacy records reopen as INR; new tools return to the chosen preferred denomination.
    store.set("fch-saved-v2:guest",JSON.stringify(saved));app.openPage("saved");clickData("[data-open-saved]",{openSaved:saved[0].id});eq(dom.fchCurrency.value,"INR");runPending();ok(dom.toolResults.innerHTML.includes("₹1.25"));app.renderTool("break-even");eq(dom.fchCurrency.value,"CAD");dom.fchCurrency.value="INR";dom.fchCurrency.handlers.change();
  }
  // Verify isolation across guest, legacy and two independently scoped accounts.
  eq(store.get("fch-saved-v1"),legacy);
  const guestRaw=store.get("fch-saved-v2:guest");
  const sample=(id,title)=>({id,toolId:"ratios",title,category:"Accounting",date:"01 JAN 2026",summary:"Illustrative test fixture"});
  const scoped={A:[sample("private-a","Account A private work")],B:[sample("private-b","Account B private work")]};
  let scope="A";
  window.FCH_PLATFORM={
    getLocalSaved:()=>scoped[scope],
    setLocalSaved:a=>{scoped[scope]=JSON.parse(JSON.stringify(a));return true}
  };
  app.openPage("saved");
  ok(main.innerHTML.includes("Account A private work"));
  ok(!main.innerHTML.includes("Account B private work"));
  ok(!main.innerHTML.includes("Bank Reconciliation"));
  ok(!main.innerHTML.includes("Legacy private fixture"));
  clickData("[data-open-saved]",{openSaved:"private-a"});ok(dom.toast.textContent.includes("unavailable or outdated"));app.openPage("saved");
  scope="B";app.refreshSavedView();
  ok(main.innerHTML.includes("Account B private work"));ok(!main.innerHTML.includes("Account A private work"));
  app.openPage("overview");ok(dom.recentWork.innerHTML.includes("Account B private work"));
  scope="A";app.refreshSavedView();
  ok(dom.recentWork.innerHTML.includes("Account A private work"));ok(!dom.recentWork.innerHTML.includes("Account B private work"));
  app.renderTool("dupont-roe");dom.dpProfit.value="100000";app.calculate();
  scope="B";app.refreshSavedView();
  eq(dom.dpProfit.value,"100000");ok(dom.toolResults.innerHTML.includes("20.00%"));
  dom.saveResult.handlers.click();
  eq(scoped.B.length,2);eq(scoped.B[0].title,"DuPont ROE Analysis");eq(scoped.A.length,1);
  eq(store.get("fch-saved-v2:guest"),guestRaw);eq(store.get("fch-saved-v1"),legacy);
  app.openPage("saved");clickData("[data-delete-saved]",{deleteSaved:"private-b"});eq(scoped.B.length,1);eq(scoped.A.length,1);
  // A broken platform scope must not read or write the guest data.
  window.FCH_PLATFORM.getLocalSaved=()=>{throw new Error("scope unavailable")};
  window.FCH_PLATFORM.setLocalSaved=()=>false;
  app.refreshSavedView();ok(!main.innerHTML.includes("Bank Reconciliation"));ok(!main.innerHTML.includes("Account A private work"));
  app.renderTool("cagr");runPending();dom.saveResult.handlers.click();eq(dom.toast.textContent,"Could not save in this browser.");
  eq(store.get("fch-saved-v2:guest"),guestRaw);eq(store.get("fch-saved-v1"),legacy);
  // If platform is unavailable entirely, the isolated guest scope remains accessible.
  delete window.FCH_PLATFORM;app.openPage("saved");ok(main.innerHTML.includes("Bank Reconciliation"));ok(!main.innerHTML.includes("Legacy private fixture"));
  return tests;
}

test("expansion independent worked examples, boundary cases and invalid input", () => {
  const assertions = unitSuite(assert, api);
  assert.ok(assertions >= 80);
});

test("actual loader source ordering, existing dispatcher, new tool navigation, search and saved results", () => {
  const root = path.join(__dirname, "..");
  const loader = fs.readFileSync(path.join(root, "fincraft-loader.js"), "utf8");
  const parts = JSON.parse(loader.match(/const parts=(\[[^\]]+\])/)[1]);
  assert.equal(parts[0], "fincraft-expansion.js");
  assert.equal(new Set(parts).size, parts.length);
  const source = parts.map(name => fs.readFileSync(path.join(root, name), "utf8")).join("");
  // Lightweight DOM harness for source-level navigation/reporting regression coverage.
  // A separate production browser smoke test is still needed to validate rendered UI.
  const assertions = integrationSuite(assert, source, (code, env) => vm.runInNewContext(code, env));
  assert.ok(assertions >= 60);
});
