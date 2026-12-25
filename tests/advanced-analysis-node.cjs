const assert=require("node:assert/strict");
require("../fincraft-advanced-analysis.js");
const api=globalThis.FCH_ADV_ANALYSIS, ids=["cagr","dupont-roe","wacc","comps","cash-flow-indirect","chart-maker"];
function run(id, overrides={}){
 const values={},events={};
 const cfg=api.config(id,{field:(k,l,v)=>{values[k]=String(v);return ""},section:()=>""});
 Object.assign(values,{xdate0:"2023-01-01",xdate1:"2023-04-01",xdate2:"2023-07-01",xdate3:"2024-01-01",xchartmode:"raw"},overrides);
 let out;
 const h={V:k=>Number(values[k]),F:(x,d=2)=>Number(x).toFixed(d),M:x=>Number(x).toFixed(2),metric:(...a)=>a,results:(a,b,c)=>out={a:Object.fromEntries(a.map(x=>[x[0],x[1]])),b,c},$:sel=>({value:values[sel.slice(1)],addEventListener:(n,f)=>events[n]=f}),download:(...a)=>out.download=a};
 assert.equal(api.calculate(id,h),true);return {...out,events};
}
for(const id of ids){assert(api.has(id));const r=run(id);assert.notEqual(r.c,"CHECK INPUTS",id);assert(!JSON.stringify(r).includes("NaN"),id)}
assert.equal(run("cagr",{xamt0:-100,xamt1:0,xamt2:0,xamt3:121}).a["Annual money-weighted return"],"21.00%");
assert.equal(run("cagr",{xamt0:-100,xamt1:200,xamt2:-120,xamt3:10}).c,"CHECK INPUTS");
assert.equal(run("cagr",{xdate1:"2022-02-01"}).c,"CHECK INPUTS");
assert.equal(run("dupont-roe").a["Five-factor ROE"],"30.00%");
assert.equal(run("dupont-roe",{xebit:0}).c,"CHECK INPUTS");
const w=run("wacc",{xbeta:1.2,xpd:0,xpe:100,xtd:0,xte:100,xrf:5,xerp:5});
assert.equal(w.a["Target WACC"],"11.00%");
assert.equal(run("wacc",{xpe:0}).c,"CHECK INPUTS");
const p=run("comps",{xm0:100,xd0:0,xc0:0,xbe0:10,xni0:5,xwt0:1,xm1:200,xd1:0,xc1:0,xbe1:10,xni1:10,xwt1:3,xwt2:0,xtbe:10,xtcash:0,xtdebt:0,xtshares:10});
assert.equal(p.a["Weighted EV/EBITDA"],"17.50x");assert.equal(p.a["Median EV/EBITDA"],"15.00x");assert.equal(p.a["EV/EBITDA implied price"],"17.50");
assert.equal(run("comps",{xwt0:0,xwt1:0,xwt2:0}).c,"CHECK INPUTS");
assert.equal(run("cash-flow-indirect").a["Operating cash flow"],"175000.00");assert.equal(run("cash-flow-indirect").a["Unexplained difference"],"0.00");
assert.equal(run("cash-flow-indirect",{xclosing:245001}).a["Unexplained difference"],"1.00");
const chart=run("chart-maker",{xchartmode:"index",xa0:100,xa4:200,xb0:50,xb4:100});assert(chart.b.includes("200.00"));chart.events.click(); 
assert.equal(run("chart-maker",{xchartmode:"index",xa0:0}).c,"CHECK INPUTS");
assert.equal(api.has("other"),false);console.log("6 advanced analysis calculators: defaults and independent known fixtures passed");
