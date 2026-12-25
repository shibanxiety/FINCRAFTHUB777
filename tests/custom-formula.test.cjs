"use strict";
const assert=require("node:assert/strict");
const {parse,evaluate,createGate,createWorkspace}=require("../fincraft-formula.js");
const checks=[];function check(name,v){assert.ok(v,name);checks.push(name)}
const close=(a,b)=>Math.abs(a-b)<1e-8;
const calc=(s,v={})=>evaluate(parse(s),v);
async function run(){
 check("precedence and grouping",calc("2+3*4")===14&&calc("(2+3)*4")===20);
 check("right-associative powers and unary precedence",calc("2^3^2")===512&&calc("-2^2")===-4&&calc("2^-2")===0.25&&calc("(-2)^2")===4);
 check("finance examples",close(calc("(revenue-cost)/revenue*100",{revenue:500,cost:300}),40)&&close(calc("principal*(1+rate/100)^years",{principal:1000,rate:10,years:2}),1210));
 check("numeric literals and case-sensitive variables",calc("a+A+1.2e2+.5",{a:1,A:2})===123.5);
 check("whitelisted functions",calc("ROUND(SQRT(9)+ABS(-2)+POW(2,3)+MIN(3,5)+MAX(2,6),1)")===22&&close(calc("LN(1)+LOG10(100)"),2));
 check("variable uniqueness and order",parse("revenue-cost+revenue").variables.join(",")==="revenue,cost");
 const failures=["alert(1)","window.location","constructor(1)","__proto__+1","2a","2(3)","1;2","1/0","sqrt(-1)","1e99*100","round(2,30)","min(1)","pow(2,3,4)","1+","1e999","x+1","(".repeat(50)+"1"+")".repeat(50),"1+".repeat(100)+"1","x".repeat(513),Array.from({length:21},(_,i)=>"x"+i).join("+")];
 for(const f of failures){assert.throws(()=>calc(f));checks.push("reject "+f.slice(0,30))}
 assert.throws(()=>calc("toString",{__proto__:null}));checks.push("no inherited variable lookup");
 assert.throws(()=>calc("x",{x:"4"}));checks.push("reject nonnumeric supplied variable");
 let user=null,authCalls=0,hold=null;
 const client={auth:{getUser:async()=>{authCalls++;if(hold)return hold;return user?{data:{user},error:null}:{data:{user:null},error:new Error("No session")}}}};
 const gate=createGate(()=>client);
 check("guest has no authenticated ticket",await gate.verify()===null);
 user={id:"owner-a"};let a=await gate.verify();check("server verified user produces ticket",a.uid==="owner-a"&&gate.current(a));
 user={id:"owner-b"};check("unexpected account changes invalidate old verified ticket",await gate.verify()===null&&!gate.current(a));
 user={id:"anon",is_anonymous:true};check("anonymous authenticated token is not treated as signed in",await gate.verify()===null);
 user={id:"owner-a"};let release;hold=new Promise(r=>release=r);let pending=gate.verify();gate.reset();release({data:{user},error:null});await pending;
 check("late verification cannot unlock after invalidation",(await pending)===null);
 hold=null;user={id:"owner-a"};a=await gate.verify();user=null;
 check("revoked server session fails closed",await gate.verify()===null&&!gate.current(a)&&authCalls>=6);
 await testUI();
 for(const name of checks)console.log("PASS",name);console.log(checks.length+" custom formula checks passed");
}
async function testUI(){
 // Minimal event/DOM test harness. All persistence/auth responses are deterministic mocks.
 class N{
   constructor(tag="div"){this.tag=tag;this.className="";this.id="";this.value="";this.dataset={};this.children=[];this.events={};this.disabled=false;this.nodes={};this.textContent="";this.parent=null;this.classList={toggle(){}}}
   get isConnected(){return this===main||!!this.parent?.isConnected}
   set innerHTML(v){this.html=v;this.children=[];this.nodes={}}
   get innerHTML(){return this.html||""}
   appendChild(n){n.parent=this;this.children.push(n);return n}
   replaceChildren(...n){for(const old of this.children)old.parent=null;this.children=[];n.forEach(x=>this.appendChild(x))}
   setAttribute(){} addEventListener(name,fn){this.events[name]=fn}
   click(){if(this.disabled)throw Error("Disabled control clicked");return this.events.click?.({target:this})}
   querySelector(s){if(s===".fch-formula-page")return this.children.find(n=>n.className==="fch-formula-page")||null;
     if(this.nodes[s])return this.nodes[s];
     if(s.startsWith("#")&&!this.innerHTML.includes('id="'+s.slice(1)+'"'))return null;
     if(s.startsWith(".")&&!this.innerHTML.includes(s.slice(1)))return null;
     const n=new N();n.parent=this;this.nodes[s]=n;return n;
   }
   querySelectorAll(s){if(s==="input")return this.children.flatMap(c=>c.children.filter(n=>n.tag==="input"));return s.split(",").flatMap(x=>{x=x.trim();if(x===".formula-saved-item")return this.querySelector(".formula-saved-list")?.children||[];if(x===".formula-example")return this.querySelector(".formula-example-buttons")?.children||[];const a=this.querySelector(x);return a?[a]:[]})}
 }
 const main=new N(),head=new N("head"),doc={head,querySelector(s){return s==="#mainContent"?main:main.querySelector(s)},getElementById(id){return head.children.find(n=>n.id===id)||null},createElement(tag){return new N(tag)}};
 let user=null,signin=0,dbCalls=[],dbRows=[],deferred=null;
 const mock={auth:{getUser:async()=>user?{data:{user},error:null}:{error:Error("no session")}},from(table){
  const info={table,eq:[]};dbCalls.push(info);
  const q={select(){return q},eq(...v){info.eq.push(v);return q},order(){return q},limit(){return q},insert(payload){info.insert=payload;return q},single(){return q},
   then(resolve,reject){if(info.insert&&deferred)return deferred.then(resolve,reject);if(info.insert){dbRows.push({id:"saved",title:info.insert.title,input_data:info.insert.input_data,output_data:info.insert.output_data});return Promise.resolve({data:{id:"saved"},error:null}).then(resolve,reject)}return Promise.resolve({data:dbRows,error:null}).then(resolve,reject)}};return q;
 }};
 const w={document:doc,FCH_PLATFORM:{client:mock,showAuth(){signin++}}};const app=createWorkspace(w);
 const flush=()=>new Promise(r=>setTimeout(r,10));const page=()=>main.children[0];
 app.open();await flush();check("guest direct route renders no calculation or save controls",!!page().querySelector(".formula-signin")&&!page().querySelector(".formula-calculate")&&!page().querySelector(".formula-save")&&dbCalls.length===0);
 page().querySelector(".formula-signin").click();check("guest gate opens existing sign-in",signin===1);
 user={id:"owner-a"};app.authChanged();await flush();check("verified user unlocks editor and owner-only saved query",!!page().querySelector(".formula-calculate")&&dbCalls[0].eq.some(x=>x[0]==="user_id"&&x[1]==="owner-a")&&dbCalls[0].eq.some(x=>x[0]==="tool_id"&&x[1]==="custom-formula"));
 page().querySelector("#formula-name").value="<img src=x onerror=alert(1)>";
 page().querySelector("#formula-expression").value="revenue-cost";page().querySelector("#formula-unit").value="₹";
 await page().querySelector(".formula-verify").click();const fields=page().querySelector(".formula-variables").querySelectorAll("input");check("expression creates labeled variable fields",fields.length===2&&fields[0].dataset.variable==="revenue"&&fields[1].dataset.variable==="cost");
 fields[0].value="150";fields[1].value="50";await page().querySelector(".formula-calculate").click();check("authenticated calculation produces result",page().querySelector(".formula-result-number").textContent==="100");
 await page().querySelector(".formula-save").click();const write=dbCalls.find(x=>x.insert);check("only verified owner is assigned and formula stores data not executable code",write.insert.user_id==="owner-a"&&write.insert.tool_id==="custom-formula"&&write.insert.input_data.expression==="revenue-cost"&&write.insert.output_data.result===100);
 const saved=page().querySelector(".formula-saved-list").children[0];check("saved name displayed as text not parsed HTML",saved.children[0].textContent==="<img src=x onerror=alert(1)>"&&saved.children[0].innerHTML==="");
 await saved.click();check("reopen restores formula and input values",page().querySelector("#formula-expression").value==="revenue-cost"&&page().querySelector(".formula-variables").querySelectorAll("input")[0].value==="150");
 await page().querySelector(".formula-calculate").click();
 let release;deferred=new Promise(r=>release=r);const pending=page().querySelector(".formula-save").click();await flush();
 user=null;app.authChanged();await flush();release({data:{id:"old-owner-save"},error:null});await pending;check("sign-out clears private inputs/saved names and ignores late save completion",!page().querySelector(".formula-calculate")&&!!page().querySelector(".formula-signin")&&!page().innerHTML.includes("revenue-cost"));
 check("signed-out UI makes no further private reads or writes",dbCalls.filter(x=>x.insert).length===2);
}
run().catch(e=>{console.error(e);process.exitCode=1});
