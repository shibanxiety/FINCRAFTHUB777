// Run: node tests/advanced-accounting-node.cjs
// Standalone advanced module contract regression; no UI or external data.
const assert=require("node:assert/strict");
const api=require("../fincraft-advanced-accounting.js").FCH_ADV_ACCOUNTING||global.FCH_ADV_ACCOUNTING;
function run(id,values={},supply="intra"){
 assert(api.has(id));
 const fields={};const cfg=api.config(id,{field:(key,l,v)=>{assert(!Object.hasOwn(fields,key));fields[key]=v;return key},section:()=>""});
 assert(cfg.f&&cfg.m);for(const key of Object.keys(values))assert(Object.hasOwn(fields,key),key);
 Object.assign(fields,values);let out;
 const handled=api.calculate(id,{V:k=>fields[k],F:(x,d=2)=>x.toFixed(d),M:x=>"₹"+x.toFixed(2),metric:(k,v,s)=>[k,v,s],results:(metrics,note,status)=>out={metrics:Object.fromEntries(metrics),note,status},$:()=>({value:supply}),download(){}});
 assert.equal(handled,true);assert(out);return out;
}
const cases=[
 [
  "depreciation",
  {
   "daCost": 1200,
   "daResidual": 0,
   "daLife": 1,
   "daMonth": 7,
   "dbCost": 2400,
   "dbResidual": 0,
   "dbLife": 2,
   "dbMonth": 1
  },
  {
   "Combined cost": 3600,
   "First fiscal year expense": 1800,
   "Full schedule (fiscal years)": 2
  }
 ],
 [
  "gst",
  {
   "gstQty0": 2,
   "gstPrice0": 100,
   "gstDisc0": 10,
   "gstRateA0": 18,
   "gstCessA0": 2,
   "gstQty1": 1,
   "gstPrice1": 100,
   "gstDisc1": 0,
   "gstRateA1": 5,
   "gstCessA1": 0,
   "gstQty2": 0
  },
  {
   "Taxable value": 280,
   "GST": 37.4,
   "CGST": 18.7,
   "SGST": 18.7,
   "Ad valorem cess": 3.6,
   "Invoice total": 321
  }
 ],
 [
  "inventory",
  {
   "piOpenQ": 10,
   "piOpenP": 10,
   "piBuyQ1": 10,
   "piBuyP1": 20,
   "piBuyQ2": 0,
   "piCloseQ": 5,
   "piSell": 12,
   "piFinish": 1,
   "piSellCost": 1
  },
  {
   "Periodic weighted average / unit": 15,
   "Cost of goods issued": 225,
   "Closing stock at cost": 75,
   "NRV write-down": 25,
   "Closing carrying amount": 50,
   "Total expense including write-down": 250
  }
 ],
 [
  "working-capital",
  {
   "awSales": 1000,
   "awCogs": 800,
   "awPurch": 600,
   "awDays": 100,
   "awInvO": 80,
   "awInvC": 80,
   "awArO": 100,
   "awArC": 100,
   "awApO": 60,
   "awApC": 60,
   "awDio": 5,
   "awDso": 5,
   "awDpo": 20
  },
  {
   "Inventory days": 10,
   "Receivable days": 10,
   "Payable days": 10,
   "Actual cash conversion cycle": 10,
   "Average operating working capital": 120,
   "Target working capital": -30,
   "Estimated cash release": 150
  }
 ],
 [
  "cost-sheet",
  {
   "csRmO": 10,
   "csPurch": 100,
   "csRmC": 20,
   "csLabour": 30,
   "csDirect": 10,
   "csFactory": 20,
   "csWipO": 10,
   "csWipC": 15,
   "csAdmin": 5,
   "csFgO": 20,
   "csFgC": 10,
   "csSelling": 20,
   "csRevenue": 250,
   "csProduced": 10,
   "csSold": 8
  },
  {
   "Materials consumed": 90,
   "Prime cost": 130,
   "Works cost": 145,
   "Cost of production": 150,
   "Cost of goods sold": 160,
   "Cost of sales": 180,
   "Operating profit": 70,
   "Production cost / unit": 15,
   "Cost of sales / unit sold": 22.5
  }
 ],
 [
  "material-variance",
  {
   "maSq": 60,
   "maSp": 2,
   "maAq": 50,
   "maAp": 3,
   "mbSq": 40,
   "mbSp": 4,
   "mbAq": 50,
   "mbAp": 3
  },
  {
   "Total material cost variance": -20,
   "Material price variance": 0,
   "Material mix variance": -20,
   "Material yield variance": 0
  }
 ],
 [
  "labour-variance",
  {
   "laSh": 60,
   "laSr": 2,
   "laAh": 60,
   "laAr": 3,
   "laIdle": 10,
   "lbSh": 40,
   "lbSr": 4,
   "lbAh": 50,
   "lbAr": 3,
   "lbIdle": 0
  },
  {
   "Total labour cost variance": -50,
   "Labour rate variance": -10,
   "Idle-time variance": -20,
   "Labour mix variance": -20,
   "Labour yield variance": 0
  }
 ],
 [
  "bank-reconciliation",
  {
   "abBank": 100,
   "abTransit": 20,
   "abOutstanding": 10,
   "abBankError": 0,
   "abBook": 90,
   "abDirectCr": 30,
   "abInterest": 5,
   "abFees": 5,
   "abDishonour": 5,
   "abDirectDr": 5,
   "abBookError": 0
  },
  {
   "Adjusted bank balance": 110,
   "Adjusted cash book balance": 110,
   "Net cash book adjustment": 20,
   "Unexplained difference": 0
  }
 ],
 [
  "eoq",
  {
   "eqDemand": 1000,
   "eqOrder": 10,
   "eqPrice": 10,
   "eqDiscount": 9,
   "eqThreshold": 100,
   "eqHold": 20,
   "eqDays": 100,
   "eqLead": 4,
   "eqSigma": 2,
   "eqZ": 1.5
  },
  {
   "Optimal order quantity": 105,
   "Selected unit price": 9,
   "Estimated safety stock": 6,
   "Reorder point": 46
  }
 ]
];
for(const [id,values,expected] of cases){
 const out=run(id,values);assert.equal(out.status,undefined,id+" known case");
 for(const [name,n] of Object.entries(expected)){const actual=Number(out.metrics[name]?.replace(/[₹,%]/g,""));assert(Number.isFinite(actual)&&Math.abs(actual-n)<.011,id+" "+name+" expected "+n+" got "+actual)}
 console.log("PASS "+id+" known case");
}
const e=run("gst",cases[1][1],"inter");assert.equal(e.metrics["IGST"],"₹37.40");assert.equal(e.metrics["CGST"],"₹0.00");
const failCases=[
 ["depreciation",{daLife:0}],["gst",{gstDisc0:101}],["inventory",{piCloseQ:300}],["working-capital",{awPurch:0}],["cost-sheet",{csRmC:10000000}],["material-variance",{maSq:0,mbSq:0}],["labour-variance",{laIdle:1000}],["bank-reconciliation",{abFees:-1}],["eoq",{eqThreshold:1}]
];
for(const [id,v] of failCases){assert.equal(run(id,v).status,"CHECK INPUTS",id+" validation")}
assert.equal(api.has("unknown"),false);assert.equal(api.calculate("unknown",{}),false);
console.log("9 known cases, inter-state GST split and 9 invalid cases passed.");
