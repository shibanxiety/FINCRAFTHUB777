// Run: node tests/advanced-methods-node.cjs. Minimal DOM harness drives the actual browser entry point.
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
function run(source,extension,assert){
 const fields=new Map(),listeners=new Map();
 function node(id){return {id,dataset:{},value:"",type:"",tagName:"DIV",disabled:false,textContent:"",classList:{toggle(){},add(){},remove(){},contains(){return false}},setAttribute(){},removeAttribute(){},addEventListener(type,fn){listeners.set(id+":"+type,fn)}}}
 const globalIds=["mainContent","crumbCurrent","globalSearch","themeToggle","sidebarToggle","toast"];
 for(const id of globalIds)fields.set(id,node(id));
 let modeIds=[],modeButtons=[];
 function parse(html,isMain){
  const ids=[];
  for(const tag of html.matchAll(/<(input|select|textarea|div|button)\b[^>]*\bid="([^"]+)"[^>]*>/g)){
   const [raw,type,id]=tag;const el=node(id);fields.set(id,el);ids.push(id);el.tagName=type.toUpperCase();el.type=(/\btype="([^"]*)"/.exec(raw)||[])[1]||type;el.value=(/\bvalue="([^"]*)"/.exec(raw)||[])[1]||"";
   if(type==="select"){el.options=[...html.slice(tag.index+raw.length).split("</select>",1)[0].matchAll(/<option value="([^"]+)"[^>]*>/g)].map(o=>({value:o[1]}));el.value=el.options[0]?.value||"";}
   if(type==="textarea")el.value=html.slice(tag.index+raw.length).split("</textarea>",1)[0];
   if(id==="fchMethodFields"){Object.defineProperty(el,"innerHTML",{set(markup){for(const key of modeIds)fields.delete(key);modeIds=parse(markup,false);el.html=markup},get(){return el.html}})}
  }
  if(isMain){modeIds=ids.filter(id=>{const el=fields.get(id);return ["INPUT","SELECT","TEXTAREA"].includes(el.tagName)&&id!=="fchMethodMode"});modeButtons=Array.from(html.matchAll(/<button[^>]+data-method-mode="([^"]+)"/g),m=>{const b=node("mode-"+m[1]);b.dataset={methodMode:m[1]};return b});}
  return ids;
 }
 const main=fields.get("mainContent");Object.defineProperty(main,"innerHTML",{set(html){this.html=html;for(const id of fields.keys())if(!globalIds.includes(id))fields.delete(id);parse(html,true)},get(){return this.html}});
 const document={querySelector(s){return fields.get(s.slice(1))||null},querySelectorAll(s){const xs=[...fields.values()];if(s==="#toolForm [data-method-mode]")return modeButtons;if(s==="#toolForm input[type='number']")return xs.filter(x=>x.type==="number");if(s==="#toolForm input,#toolForm select,#toolForm textarea")return xs.filter(x=>["INPUT","SELECT","TEXTAREA"].includes(x.tagName));return []},body:node("body"),documentElement:{dataset:{}},addEventListener(){}};
 const window={addEventListener(){}},storage={getItem(){return null},setItem(){}};
 Function("window",extension)(window);
 // Expose private snapshot methods in test only; production mode still runs unchanged.
 source=source.replace(/\}\)\(\);\s*$/, "window.__test={captureInputData,restoreSavedInputs};})();");
 Function("document","window","localStorage","setTimeout","clearTimeout",source)(document,window,storage,()=>0,()=>{});
 assert(window.FCH_APP_READY);
 const change=mode=>{const e=fields.get("fchMethodMode");assert(e);const b=modeButtons.find(x=>x.dataset.methodMode===mode);assert(b);listeners.get(b.id+":click")();assert.equal(e.value,mode)};
 function tool(id,values={}){window.FCH_APP.renderTool(id);assert(fields.get("fchMethodMode").value==="basic");change("advanced");for(const [k,v] of Object.entries(values)){assert(fields.has(k),k);fields.get(k).value=String(v)}window.FCH_APP.calculate();return fields.get("toolResults").innerHTML;}
 function numeric(html,name,want){const row=[...html.matchAll(/<div class="result-metric"><small>(.*?)<\/small><strong>(.*?)<\/strong>/g)].find(x=>x[1]===name);assert(row,"Missing "+name);const v=Number(row[2].replace(/[₹,%\s]/g,"").replace(/(?:years|months|x)$/,""));assert(Math.abs(v-want)<.011,name+": "+v+" != "+want);}
 const cases=[
 ["break-even",{aPrice:30,aVariable:10,aMix:2,bPrice:50,bVariable:20,bMix:1,advFixed:700,advTarget:140,advBundles:12},{"Break-even bundles":10,"Target-profit bundles":12,"Expected profit":140,"Break-even sales":1100}],
 ["ratios",{advRevenue:1000,advPAT:100,assetsOpen:400,assetsClose:600,equityOpen:200,equityClose:300},{"DuPont ROE":40,"Asset turnover":2,"Equity multiplier":2}],
 ["dcf",{advWacc:10,advGrowth:0,advCash:20,advDebt:30,advShares:10,advFc0:100,advFc1:100,advFc2:100,advFc3:100,advFc4:100},{"Enterprise value":1000,"Implied value / share":99}],
 ["dcf",{terminalMethod:"multiple",advWacc:0,exitEbitda:100,exitMultiple:5,advCash:0,advDebt:0,advShares:10,advFc0:100,advFc1:100,advFc2:100,advFc3:100,advFc4:100},{"Enterprise value":1000,"Implied value / share":100}],
 ["npv-irr",{advInvestment:100,advDiscount:0,financeRate:0,reinvestRate:0,advCf0:50,advCf1:50,advCf2:0,advCf3:0,advCf4:0},{"Net present value":0,"Modified IRR":0,"Discounted payback":2}],
 ["emi",{advPrincipal:1200,advRate:0,advMonths:12,prepayMonth:3,prepayAmount:300,origFee:0,prepayFee:0},{"Original monthly EMI":100,"Reduce tenure: months saved":3,"Reduce EMI: new payment":66.67,"Reduce tenure: net savings":0}]
 ];
 for(const [id,inputs,wants] of cases){const h=tool(id,inputs);for(const [k,v] of Object.entries(wants))numeric(h,k,v);const saved=window.__test.captureInputData();assert(saved.fchMethodMode==="advanced");window.FCH_APP.renderTool(id);assert(window.__test.restoreSavedInputs(saved),"Advanced saved input restore");window.FCH_APP.calculate();for(const [k,v] of Object.entries(wants))numeric(fields.get("toolResults").innerHTML,k,v);change("basic");assert(!fields.has(Object.keys(inputs)[0]));assert(fields.get("saveResult").disabled);assert(fields.get("toolResults").innerHTML.includes("XXX"));}
 for(const [id,inputs] of [["break-even",{aMix:0}],["ratios",{equityOpen:0,equityClose:0}],["dcf",{advWacc:4,advGrowth:4}],["npv-irr",{advDiscount:-100}],["emi",{advPrincipal:1200,advRate:0,advMonths:12,prepayMonth:3,prepayAmount:901}],["emi",{advRate:""}]]){assert(/CHECK INPUTS/.test(tool(id,inputs)),id+" invalid");assert(fields.get("saveResult").disabled);}
 window.FCH_APP.renderTool("break-even");const legacy=window.__test.captureInputData();delete legacy.fchMethodMode;legacy.fixed="1000";assert(window.__test.restoreSavedInputs(legacy));assert(fields.get("fixed").value==="1000");
 return "6 known cases, 6 invalid cases, advanced snapshot roundtrip, Basic switch and legacy restore passed.";
}
if(typeof require==="function"){
 const source=[0,1,2,3,4].map(i=>fs.readFileSync(path.join(__dirname,"..","fincraft-part-0"+i+".txt"),"utf8")).join("");
 console.log(run(source,fs.readFileSync(path.join(__dirname,"..","fincraft-advanced.js"),"utf8"),assert));
}
