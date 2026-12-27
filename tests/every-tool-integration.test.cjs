/* Run: node --test tests/every-tool-integration.test.cjs */
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const read=file=>fs.readFileSync(path.join(__dirname,"..",file),"utf8");
const loader=read("fincraft-loader.js");
const paths=JSON.parse(loader.match(/const parts=(\[[^\]]+\]);/)[1]);
const app=paths.map(read).join("");
const window={};
const context=vm.createContext({window});
for(const file of ["fincraft-expansion.js","fincraft-demand.js","fincraft-advanced.js","fincraft-advanced-accounting.js","fincraft-advanced-planning.js","fincraft-advanced-analysis.js"])vm.runInContext(read(file),context,{filename:file});
const core0=read("fincraft-part-00.txt"),core1=read("fincraft-part-01.txt"),core2=read("fincraft-part-02.txt"),core4=read("fincraft-part-04.txt");
const ids=[...Array.from(core0.matchAll(/^\["([^"]+)","([^"]+)"/gm),x=>x[1]),...window.FCH_EXPANSION.tools.map(x=>x[0]),...window.FCH_DEMAND.tools.map(x=>x[0])];

function verifyRegistry(window, ids){
const mods=["FCH_ADVANCED","FCH_ADV_ACCOUNTING","FCH_ADV_PLANNING","FCH_ADV_ANALYSIS"];
const dec=s=>String(s??"").replace(/&(?:amp|quot|lt|gt|#39);/g,x=>({"&amp;":"&","&quot;":"\"","&lt;":"<","&gt;":">","&#39;":"'"}[x]));
const attrs=s=>Object.fromEntries([...s.matchAll(/([\w-]+)=["']([^"']*)["']/g)].map(x=>[x[1],dec(x[2])]));
const field=(id,label,v,u,h)=>'<input id="'+id+'" type="number" value="'+v+'">',section=()=>'',F=(v,d=2)=>Number.isFinite(v)?v.toFixed(d):"—",M=v=>Number.isFinite(v)?"₹"+v.toFixed(2):"—",E=s=>String(s??"");
const out=[];
for(const id of ids){
 const owners=mods.filter(m=>window[m]?.has(id));
 if(owners.length!==1){out.push({id,owners,error:"missing/duplicate owner"});continue}
 const m=window[owners[0]],c=m.config(id,{field,section}),vals={};
 if(!c||typeof c.f!=="string"||typeof c.m!=="string"){out.push({id,error:"config"});continue}
 for(const x of c.f.matchAll(/<input\b([^>]+)>/g)){const a=attrs(x[1]);if(a.id)vals[a.id]=a.value??""}
 for(const x of c.f.matchAll(/<select\b([^>]+)>([\s\S]*?)<\/select>/g)){const a=attrs(x[1]);const opts=[...x[2].matchAll(/<option\b([^>]*)>([\s\S]*?)<\/option>/g)];const selected=opts.find(o=>/\bselected\b/.test(o[1]))??opts[0];if(a.id&&selected)vals[a.id]=attrs(selected[1]).value??dec(selected[2])}
 for(const x of c.f.matchAll(/<textarea\b([^>]+)>([\s\S]*?)<\/textarea>/g)){const a=attrs(x[1]);if(a.id)vals[a.id]=dec(x[2])}
 const $=sel=>{const k=sel.slice(1);return Object.hasOwn(vals,k)?{value:vals[k],addEventListener(){}}:{addEventListener(){}};};
 const V=(id,d=0)=>Number.isFinite(Number(vals[id]))?Number(vals[id]):d;
 let result=null;
 try{
 const handled=m.calculate(id,{V,F,M,E,$,metric:(name,value)=>({name,value}),results:(items,note,meta="CALCULATED")=>result={items,note,meta},download(){}});
 const bad=!handled||!result||/^CHECK /.test(result.meta)||!result.items?.length||result.items.some(x=>/\b(?:NaN|Infinity)\b/.test(String(x.value)));
 out.push({id,owner:owners[0],fieldCount:Object.keys(vals).length,meta:result?.meta,first:result?.items?.[0],error:bad?result?.note??"No result":null});
 }catch(e){out.push({id,owner:owners[0],error:e.message})}
}
return out
}

test("production entry point includes all modules before shared code and compiles",()=>{
 assert.equal(ids.length,29);assert.equal(new Set(ids).size,29);
 for(const name of ["fincraft-advanced.js","fincraft-advanced-accounting.js","fincraft-advanced-planning.js","fincraft-advanced-analysis.js","fincraft-formula.js"]){assert.ok(paths.includes(name),name);assert.ok(paths.indexOf(name)<paths.indexOf("fincraft-part-00.txt"),name)}
 assert.ok(paths.every(p=>fs.existsSync(path.join(__dirname,"..",p))));
 assert.doesNotThrow(()=>new vm.Script(app));
});

test("every real Advanced registry owns exactly one calculator and calculates its defaults",()=>{
 const out=verifyRegistry(window,ids);
 assert.equal(out.length,29);
 assert.deepEqual(out.filter(x=>x.error),[]);
 for(const row of out){assert.ok(row.fieldCount>0,row.id);assert.notEqual(row.meta,"CHECK INPUTS",row.id);assert.ok(row.first,row.id)}
});

test("all 29 Simple configs and shared actions render; only Formula is marked locked",()=>{
 const field=(id,label,v)=>'<input id="'+id+'" value="'+v+'">',section=()=>"",E=s=>String(s??"");
 const configSource=core1.slice(core1.indexOf("function cfg("))+core2.slice(0,core2.indexOf("function methodForm("));
 const baseCfg=new Function("field","section","E",configSource+";return cfg")(field,section,E);
 const findAdvanced=core0.slice(core0.indexOf("function advancedModule("),core0.indexOf("function advancedError("));
 const form=core2.slice(core2.indexOf("function methodForm("),core2.indexOf("function syncMethodButtons("));
 const render=new Function("window",findAdvanced+form+";return methodForm")(window);
 for(const id of ids){
  const c=window.FCH_EXPANSION.config(id,{field,section})||window.FCH_DEMAND.config(id,{field,section})||baseCfg(id);
  assert.ok(c&&typeof c.f==="string"&&typeof c.m==="string",id+" simple config");
  const html=render(id,c);
  assert.match(html,/data-method-mode="basic" aria-pressed="true"/,id);
  assert.match(html,/data-method-mode="advanced" aria-pressed="false"/,id);
  assert.doesNotMatch(html,/data-method-mode="advanced"[^>]*disabled/,id);
  assert.match(html,/Make Your Formula/);assert.match(html,/Sign-in required/);
  assert.match(html,/value="basic">Simple/);assert.match(html,/Simple and Advanced are free to use/);
 }
 assert.match(read("fincraft-formula.js"),/openFromTool/);
 assert.match(core2,/mod\.openFromTool\(t\[0\],t\[1\],denomination\)/);
});

test("saved mode survives, old Simple snapshots migrate, invalid snapshots roll back, per-mode drafts persist",()=>{
 const a=core2.slice(core2.indexOf("function syncMethodButtons"),core2.indexOf("function awaitRun"));
 const b=core4.slice(core4.indexOf("function captureInputData"),core4.indexOf("function openSavedResult"));
 const run=new Function("assert",`let activeTool="test",methodDrafts=Object.create(null),last=null;const select={id:"fchMethodMode",tagName:"SELECT",type:"select-one",value:"basic",options:[{value:"basic"},{value:"advanced"}]};let fields=[{id:"x",type:"number",tagName:"INPUT",value:"10"}];const panel={set innerHTML(s){fields=[{id:s.startsWith("a")?"y":"x",type:"number",tagName:"INPUT",value:s.startsWith("a")?"20":"10"}]}};const buttons=["basic","advanced"].map(mode=>({dataset:{methodMode:mode},selected:false,classList:{toggle(){}},setAttribute(k,v){this.selected=v==="true"}}));const $=id=>id==="#fchMethodMode"?select:id==="#fchMethodFields"?panel:null;const $$=()=>buttons;const cfg=()=>({f:"b",m:"basic formula"});const advancedModule=()=>({config:()=>({f:"a",m:"advanced formula"})});const snapshotControls=()=>[select,...fields];const currencyForm=c=>c,awaitRun=()=>last=select.value;const field=()=>{},section=()=>{},toast=()=>{};`+a+b+`
 syncMethodButtons();assert.equal(select.value,"basic");assert.ok(buttons[0].selected);
 fields[0].value="17";switchMethod("test","advanced");assert.equal(select.value,"advanced");assert.equal(fields[0].value,"20");assert.ok(buttons[1].selected);assert.equal(last,"advanced");
 fields[0].value="27";switchMethod("test","basic");assert.equal(fields[0].value,"17");assert.equal(last,"basic");switchMethod("test","advanced");assert.equal(fields[0].value,"27");assert.equal(captureInputData().fchMethodMode,"advanced");
 assert.ok(restoreSavedInputs({fchMethodMode:"advanced",y:"42"}));assert.equal(fields[0].value,"42");
 assert.equal(restoreSavedInputs({fchMethodMode:"basic",BAD:"1"}),false);assert.equal(select.value,"advanced");assert.equal(fields[0].value,"42");assert.equal(last,"advanced");
 assert.ok(restoreSavedInputs({x:"51"}));assert.equal(select.value,"basic");assert.equal(fields[0].value,"51");
 assert.equal(restoreSavedInputs({fchMethodMode:"bad",x:"17"}),false);assert.equal(fields[0].value,"51");
 `);run(assert);
});

test("actual shared shell binds both method buttons and waits for Run before calculating",()=>{
 const shellSource=core2.slice(core2.indexOf("function awaitRun("),core2.indexOf("function metric("));
 const run=new Function("assert",`
 let activeTool=null,currentPage="overview",methodDrafts={},count=0,switched=[],formula=[],saved=0,reset=0;
 const t=["test","Test Tool","Accounting"],tools=[t],c={f:"<input>",m:"method"},main={innerHTML:""};
 const element=()=>({dataset:{},focus(){},getBoundingClientRect(){return {top:120}},events:{},addEventListener(type,fn){this.events[type]=fn}});
 const els=Object.fromEntries(["#toolResults","#toolForm","#runCalculation","#resetTool","#saveResult","#fchFormulaForTool"].map(id=>[id,element()]));
 const buttons=["basic","advanced"].map(mode=>Object.assign(element(),{dataset:{methodMode:mode}}));
 const $=id=>els[id]||null;const $$=id=>id==="#toolForm [data-method-mode]"?buttons:[];
 const E=s=>String(s??""),currencyLabel=()=>"INR",window={innerHeight:800},methodForm=()=>c.f,nav=()=>{},calculate=()=>{count++;els["#toolResults"].dataset.resultState="computed";els["#saveResult"].disabled=false},toast=()=>{},
 switchMethod=(id,mode)=>switched.push([id,mode]),openToolFormula=t=>formula.push(t[0]),saveResult=()=>saved++,setMethodMode=()=>{reset++;return true};
 `+shellSource+`
 shell(t,c);assert.equal(count,0);assert.ok(els["#toolResults"].innerHTML.includes("XXX"));assert.ok(els["#saveResult"].disabled);
 assert.equal(activeTool,"test");assert.equal(currentPage,"tool");
 buttons[0].events.click();buttons[1].events.click();assert.deepEqual(switched,[["test","basic"],["test","advanced"]]);
 els["#fchFormulaForTool"].events.click();assert.deepEqual(formula,["test"]);
 els["#runCalculation"].events.click();assert.equal(count,1);
 els["#saveResult"].events.click();assert.equal(saved,1);els["#resetTool"].events.click();assert.equal(reset,1);assert.equal(count,1);assert.ok(els["#saveResult"].disabled);
 `);run(assert)
});
