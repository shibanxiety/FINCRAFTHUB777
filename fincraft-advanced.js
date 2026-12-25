/* Advanced methods for existing calculators. All amounts are user-entered assumptions. */
(function(root){
"use strict";
const definitions={
 "break-even":{
  method:"Fixed sales mix: calculate contribution per composite bundle, round required bundles up and multiply by the number of units of each product. This model assumes an unchanged integer sales mix.",
  groups:[["01 / PRODUCT A",["aPrice","Selling price",500,"₹"],["aVariable","Variable cost",300,"₹"],["aMix","Units per bundle",2,"units"]],["02 / PRODUCT B",["bPrice","Selling price",800,"₹"],["bVariable","Variable cost",500,"₹"],["bMix","Units per bundle",1,"units"]],["03 / SALES PLAN",["advFixed","Fixed costs",250000,"₹"],["advTarget","Target operating profit",100000,"₹"],["advBundles","Expected sales",500,"bundles"]]]
 },
 "dcf":{
  method:"Explicit five-year FCFF forecast with a choice of perpetuity growth or exit EV/EBITDA multiple. Discount year-end flows using WACC; sensitivity varies WACC and the selected terminal assumption by the entered increments. All outputs are analytical estimates, not recommendations.",
  groups:[["01 / CAPITAL & TERMINAL ASSUMPTIONS",["advWacc","WACC",12,"%"],["advGrowth","Perpetuity growth",4,"%"],["exitEbitda","Year 5 EBITDA",25000000,"₹"],["exitMultiple","Exit EV/EBITDA",8,"x"],["advCash","Cash",15000000,"₹"],["advDebt","Debt",42000000,"₹"],["advShares","Diluted shares",1000000,"shares"]],["02 / PROJECTED FCFF",...[10000000,12000000,13800000,15600000,17500000].map((v,i)=>["advFc"+i,"Year "+(i+1)+" FCFF",v,"₹"])],["03 / SENSITIVITY",["waccStep","WACC variation",1,"percentage points"],["gStep","Growth variation",0.5,"percentage points"],["multipleStep","Multiple variation",1,"x"]]],
  select:["terminalMethod","Terminal method",[["growth","Perpetuity growth"],["multiple","Exit EV/EBITDA multiple"]]]
 },
 "ratios":{
  method:"Three-factor DuPont ROE = net profit margin × revenue / average assets × average assets / average equity. Average balances use opening and closing financial positions. Flow figures must cover the same period.",
  groups:[["01 / INCOME STATEMENT",["advRevenue","Revenue",36000000,"₹"],["advPAT","Profit after tax",3600000,"₹"]],["02 / FINANCIAL POSITION",["assetsOpen","Opening total assets",20000000,"₹"],["assetsClose","Closing total assets",24000000,"₹"],["equityOpen","Opening equity",10000000,"₹"],["equityClose","Closing equity",12000000,"₹"]]]
 },
 "npv-irr":{
  method:"MIRR = (future value of positive cash flows at reinvestment rate ÷ present value of negative cash flows at financing rate)^(1/n) − 1. NPV discounts each flow at the project discount rate, and discounted payback interpolates within a year when cumulative discounted cash flow becomes non-negative.",
  groups:[["01 / PROJECT ASSUMPTIONS",["advInvestment","Initial investment",1000000,"₹"],["advDiscount","Project discount rate",12,"%"],["financeRate","Finance rate",10,"%"],["reinvestRate","Reinvestment rate",8,"%"]],["02 / NET CASH FLOWS",...[260000,300000,340000,360000,380000].map((v,i)=>["advCf"+i,"Year "+(i+1)+" cash flow",v,"₹"])]]
 },
 "emi":{
  method:"Fixed nominal annual rate divided by 12 with monthly reducing balance. One prepayment follows the scheduled instalment in the selected month. Compare keeping EMI unchanged (shorter tenure) or recalculating EMI over remaining tenure. Optional fixed prepayment fee is not financed; upfront origination fee is paid separately. The model excludes rate resets, lender rounding and fee/tax rules.",
  groups:[["01 / LOAN",["advPrincipal","Principal",1000000,"₹"],["advRate","Nominal annual interest",9,"%"],["advMonths","Original tenure",120,"months"],["origFee","Upfront fee",0,"₹"]],["02 / PREPAYMENT",["prepayMonth","Prepay after instalment",12,"month"],["prepayAmount","Extra principal payment",150000,"₹"],["prepayFee","Fixed prepayment fee",0,"₹"]]]
 }
};
const has=id=>Object.prototype.hasOwnProperty.call(definitions,id);
function config(id,{field,section}){const d=definitions[id];if(!d)return null;const s=d.select;const selector=s?'<div class="field full"><label for="'+s[0]+'">'+s[1]+'</label><select id="'+s[0]+'">'+s[2].map(o=>'<option value="'+o[0]+'">'+o[1]+'</option>').join("")+'</select></div>':"";return {f:'<div class="tool-form-grid">'+selector+d.groups.map(g=>section(g[0])+g.slice(1).map(x=>field(...x)).join("")).join("")+'</div>',m:d.method}}
function calculate(id,h){
 const {V,F,M,metric,results,$,download}=h;
 const fail=msg=>{results([metric("Input check","—")],msg,"CHECK INPUTS");return true};
 const num=(...ids)=>ids.map(x=>V(x)), nonneg=xs=>xs.every(x=>x>=0), sum=xs=>xs.reduce((a,b)=>a+b,0), fin=xs=>xs.every(Number.isFinite), pct=x=>F(x*100)+"%", clean=x=>Math.abs(x)<.005?0:x;
 const emit=(items,note)=>{if(items.some(x=>x==null))return fail("The assumptions exceed the numerical range.");results(items,note);return true};
 const matrix=(heads,rows)=>'<div class="budget-table-wrap"><table class="data-table"><thead><tr>'+heads.map(x=>'<th>'+x+'</th>').join("")+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(x=>'<td>'+x+'</td>').join("")+'</tr>').join("")+'</tbody></table></div>';
 if(id==="break-even"){
  const [p1,v1,m1,p2,v2,m2,f,t,a]=num("aPrice","aVariable","aMix","bPrice","bVariable","bMix","advFixed","advTarget","advBundles");
  if(!nonneg([v1,v2,f,t,a])||p1<=0||p2<=0||!Number.isSafeInteger(m1)||!Number.isSafeInteger(m2)||m1<1||m2<1||!Number.isSafeInteger(a))return fail("Enter positive prices, whole positive mix quantities, whole non-negative expected bundles, and non-negative costs and profit target.");
  const sales=p1*m1+p2*m2,con=(p1-v1)*m1+(p2-v2)*m2;
  if(!fin([sales,con])||con<=0)return fail("Total contribution per bundle must be positive and finite.");
  const b=Math.ceil(f/con),q=Math.ceil((f+t)/con),expected=a*con-f;
  if(!fin([b,q,b*sales,q*sales,expected,b*m1,b*m2,q*m1,q*m2]))return fail("The assumptions exceed the numerical range.");
  return emit([metric("Contribution / bundle",M(con),pct(con/sales)),metric("Break-even bundles",F(b,0)),metric("Break-even sales",M(b*sales),"Rounded up to complete bundles"),metric("Target-profit bundles",F(q,0)),metric("Target-profit sales",M(q*sales)),metric("Expected profit",M(expected)),metric("Margin of safety",a>0?pct((a-f/con)/a):"—","Based on exact break-even threshold")],"Fixed sales mix. "+matrix(["Level","Product A units","Product B units"],[["Break-even",F(b*m1,0),F(b*m2,0)],["Target profit",F(q*m1,0),F(q*m2,0)]]));
 }
 if(id==="ratios"){
  const [r,p,ao,ac,eo,ec]=num("advRevenue","advPAT","assetsOpen","assetsClose","equityOpen","equityClose");
  const a=ao/2+ac/2,e=eo/2+ec/2;
  if(r<=0||!nonneg([ao,ac,eo,ec])||a<=0||e<=0)return fail("Revenue, average assets and average equity must be positive; opening and closing balances cannot be negative for this DuPont model.");
  const margin=p/r,turn=r/a,lev=a/e,roe=p/e,roa=p/a;
  if(!fin([margin,turn,lev,roe,roa]))return fail("The assumptions exceed the numerical range.");
  return emit([metric("Net profit margin",pct(margin)),metric("Asset turnover",F(turn)+"x"),metric("Equity multiplier",F(lev)+"x"),metric("DuPont ROE",pct(roe),"Margin × turnover × multiplier"),metric("Return on assets",pct(roa)),metric("Average total assets",M(a)),metric("Average equity",M(e))],"Uses average opening and closing balances, not only closing balances. Cash flows and balances should describe the same period.");
 }
 if(id==="dcf"){
  const [wp,gp,eb,m,cash,debt,shares,ws,gs,ms]=num("advWacc","advGrowth","exitEbitda","exitMultiple","advCash","advDebt","advShares","waccStep","gStep","multipleStep");
  const fc=Array.from({length:5},(_,i)=>V("advFc"+i)),growth=$("#terminalMethod").value==="growth",w=wp/100,g=gp/100,terminal=growth?g:m,step=growth?gs/100:ms;
  if(w<=-1||shares<=0||!nonneg([cash,debt,ws,gs,ms])||(growth?(g<=-1||w<=g||fc[4]<0):(eb<0||m<0)))return fail("Enter positive shares, non-negative cash, debt and sensitivity steps. Growth mode requires WACC above growth, both above −100%, and non-negative final FCFF. Exit multiple mode requires non-negative EBITDA and multiple.");
  function val(rate,t){if(rate<=-1||(growth?(rate<=t||t<=-1):t<0))return null;const pf=sum(fc.map((v,i)=>v/(1+rate)**(i+1))),tv=growth?fc[4]*(1+t)/(rate-t):eb*t,pt=tv/(1+rate)**5,ev=pf+pt,eq=ev+cash-debt,per=eq/shares;return fin([pf,tv,pt,ev,eq,per])?{pf,tv,pt,ev,eq,per}:null}
  const b=val(w,terminal);if(!b)return fail("The base valuation exceeds the numerical range.");
  const ts=[terminal-step,terminal,terminal+step],rs=[w-ws/100,w,w+ws/100],rows=rs.map(r=>[pct(r),...ts.map(t=>{const x=val(r,t);return x?M(x.per):"—"})]);
  return emit([metric("PV forecast FCFF",M(b.pf)),metric("Terminal value",M(b.tv)),metric("PV terminal value",M(b.pt),b.ev>0&&b.pt>=0?pct(b.pt/b.ev)+" of EV":""),metric("Enterprise value",M(b.ev)),metric("Equity value",M(b.eq)),metric("Implied value / share",M(b.per))],"Sensitivity: implied equity value per share at different WACC and "+(growth?"growth rates":"exit multiples")+". Invalid combinations are shown as unavailable."+matrix(["WACC",...ts.map(t=>growth?pct(t):F(t)+"x")],rows));
 }
 if(id==="npv-irr"){
  const [inv,dp,fp,rp]=num("advInvestment","advDiscount","financeRate","reinvestRate"),flows=[-inv,...Array.from({length:5},(_,i)=>V("advCf"+i))],d=dp/100,f=fp/100,r=rp/100,n=flows.length-1;
  if(inv<=0||[d,f,r].some(x=>x<=-1))return fail("Initial investment must be positive and all discount, finance and reinvestment rates must exceed −100%.");
  const pv=flows.map((x,i)=>x/(1+d)**i),npv=sum(pv),neg=-sum(flows.map((x,i)=>Math.min(0,x)/(1+f)**i)),pos=sum(flows.map((x,i)=>Math.max(0,x)*(1+r)**(n-i))),mirr=pos>0&&neg>0?(pos/neg)**(1/n)-1:null;
  let cum=pv[0],pay=null,recross=false;const rows=[["0",M(flows[0]),M(pv[0]),M(cum)]];
  for(let i=1;i<=n;i++){const prev=cum;cum+=pv[i];if(pay===null&&cum>=0&&prev<0&&pv[i]>0)pay=i-1-prev/pv[i];else if(pay!==null&&cum<0)recross=true;rows.push([String(i),M(flows[i]),M(pv[i]),M(cum)])}
  if(!fin([npv,neg,pos,...pv])||(mirr!==null&&!Number.isFinite(mirr)))return fail("The assumptions exceed the numerical range.");
  return emit([metric("Net present value",M(clean(npv))),metric("Modified IRR",mirr===null?"—":pct(mirr),"Uses finance and reinvestment rates"),metric("Discounted payback",pay===null?"Not recovered":F(pay)+" years",recross?"Later flows reverse recovery":"First recovery"),metric("PV negative cash flows",M(neg)),metric("FV positive cash flows",M(pos))],"Five-year project with year-end flows. MIRR is unavailable if no positive cash flow exists. Discounted payback uses interpolation; later negative flows may reverse recovery."+matrix(["Year","Cash flow","Discounted cash flow","Cumulative PV"],rows));
 }
 if(id==="emi"){
  const [p,annual,n,orig,k,extra,fee]=num("advPrincipal","advRate","advMonths","origFee","prepayMonth","prepayAmount","prepayFee"),r=annual/1200;
  if(p<=0||annual<0||!Number.isInteger(n)||n<2||n>600||!Number.isInteger(k)||k<1||k>=n||extra<=0||!nonneg([orig,fee])||orig>=p)return fail("Enter principal above zero, non-negative rate and fees, 2–600 months, a prepayment month before maturity and a positive extra principal payment. Upfront fee must be below principal.");
  const payment=(b,t)=>r===0?b/t:b*r/(-Math.expm1(-t*Math.log1p(r))),initial=payment(p,n);
  if(!Number.isFinite(initial)||initial<=0)return fail("The assumptions exceed the numerical range.");
  function schedule(strategy){let bal=p,emi=initial,interest=0,actualExtra=0,rows=[];for(let i=1;i<=n&&bal>1e-7;i++){const opening=bal,charge=bal*r;let paid=i===n?bal+charge:Math.min(emi,bal+charge);bal=Math.max(0,bal+charge-paid);let x=0; if(strategy!=="base"&&i===k){x=Math.min(extra,bal);bal-=x;actualExtra=x;if(strategy==="emi"&&bal>0)emi=payment(bal,n-i)} interest+=charge;rows.push({i,opening,charge,paid,x,bal});if(!fin([bal,interest,paid,emi]))return null;}return {rows,interest,actualExtra,months:rows.length,after:strategy!=="base"&&rows.length<=k?0:strategy==="emi"?emi:initial}}
  const base=schedule("base"),ten=schedule("tenure"),lower=schedule("emi");if(!base||!ten||!lower||ten.actualExtra<extra-.005)return fail("Prepayment exceeds outstanding principal after the selected instalment, or the schedule exceeds the numerical range.");
  const reduction=x=>base.interest-x.interest-fee,headers=["Scenario","Monthly EMI after prepay","Months","Interest","Interest savings after fee","Total cash paid"],row=(name,x)=>[name,M(x.after),F(x.months,0),M(x.interest),x===base?"—":M(clean(reduction(x))),M(p+x.interest+orig+(x===base?0:fee))];
  function apr(s,prepay){const net=p-orig;if(net<=0)return null;const pv=rate=>sum(s.rows.map(q=>(q.paid+q.x+(prepay&&q.i===k?fee:0))/(1+rate)**q.i));let lo=0,hi=1;while(pv(hi)>net&&hi<1e8)hi*=2;if(pv(hi)>net)return null;for(let i=0;i<100;i++){const mid=(lo+hi)/2;if(pv(mid)>net)lo=mid;else hi=mid}return ((lo+hi)/2)*12;}
  const baseApr=apr(base,false),tenApr=apr(ten,true),lowerApr=apr(lower,true);
  const scheduleRows=base.rows.map((q,i)=>[String(q.i),M(q.bal),ten.rows[i]?M(ten.rows[i].bal):"—",lower.rows[i]?M(lower.rows[i].bal):"—"]);
  const csv=["Scenario,Month,Opening principal,Interest,Scheduled payment,Prepayment,Prepayment fee,Closing principal",...[["Baseline",base],["Reduce tenure",ten],["Reduce EMI",lower]].flatMap(([name,s])=>s.rows.map(q=>[name,q.i,q.opening.toFixed(2),q.charge.toFixed(2),q.paid.toFixed(2),q.x.toFixed(2),name!=="Baseline"&&q.i===k?fee.toFixed(2):"0.00",q.bal.toFixed(2)].join(",")))].join("\n");
  emit([metric("Original monthly EMI",M(initial)),metric("Reduce tenure: months saved",F(n-ten.months,0)),metric("Reduce EMI: new payment",M(lower.after)),metric("Reduce tenure: net savings",M(clean(reduction(ten)))),metric("Reduce EMI: net savings",M(clean(reduction(lower)))),metric("Estimated annualized cash-flow rate",baseApr===null?"—":pct(baseApr),"Baseline including upfront fee"),metric("Reduce tenure: annualized rate",tenApr===null?"—":pct(tenApr)),metric("Reduce EMI: annualized rate",lowerApr===null?"—":pct(lowerApr))],"Comparative reducing-balance loan estimate. Rate = monthly cash-flow IRR × 12, not a statutory lender APR; excludes tax and unspecified charges. Total cash paid includes upfront and applicable prepayment fee."+matrix(headers,[row("Baseline",base),row("Reduce tenure",ten),row("Reduce EMI",lower)])+"<p>Monthly closing principal</p>"+matrix(["Month","Baseline","Reduce tenure","Reduce EMI"],scheduleRows)+'<div class="tool-actions"><button class="button button-secondary button-small" id="advLoanExport">Export complete repayment CSV ↓</button></div>');
  $("#advLoanExport")?.addEventListener("click",()=>download("loan-prepayment-comparison.csv",csv,"text/csv"));return true;
 }
 return false;
}
root.FCH_ADVANCED={has,config,calculate};
})(typeof window!=="undefined"?window:globalThis);
