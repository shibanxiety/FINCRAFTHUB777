/* Isolated advanced analytical models; all data entered by the user. */
(function(root){
"use strict";
const f=(id,label,value,unit="₹")=>[id,label,value,unit];
const defs={
cagr:{method:"Money-weighted annual return (XIRR), actual days / 365. Enter investor cash flows: contributions negative, withdrawals and final value positive. This model accepts conventional flows (one sign change) to avoid ambiguous multiple IRRs.",groups:[["01 / DATED INVESTOR FLOWS",...Array.from({length:4},(_,i)=>f("xamt"+i,"Cash flow "+(i+1),[-100000,-20000,0,150000][i]))]],date:true},
"dupont-roe":{method:"Five-factor DuPont: tax burden × interest burden × EBIT margin × asset turnover × equity multiplier. Use opening and closing asset/equity balances and consistent period profit figures.",groups:[["01 / INCOME STATEMENT",f("xrev","Revenue",1000000),f("xebit","EBIT",200000),f("xebt","Profit before tax",160000),f("xpat","Profit after tax",120000)],["02 / OPENING & CLOSING BALANCES",f("xao","Opening assets",700000),f("xac","Closing assets",900000),f("xeo","Opening equity",400000),f("xec","Closing equity",400000)]]},
wacc:{method:"Unlever peer beta using peer market-value debt/equity and tax rate, then relever at target capital structure. CAPM equity cost plus tax-adjusted debt cost weighted by market-value financing. Assumes debt beta is zero and full interest tax shield.",groups:[["01 / PEER RISK",f("xbeta","Peer levered beta",1.2,"x"),f("xpd","Peer market debt",500000),f("xpe","Peer market equity",1000000),f("xpt","Peer tax rate",25,"%")],["02 / TARGET FINANCING",f("xtd","Target market debt",300000),f("xte","Target market equity",700000),f("xtt","Target tax rate",25,"%"),f("xrf","Risk-free rate",6,"%"),f("xerp","Equity risk premium",5,"%"),f("xkd","Pre-tax debt cost",9,"%")]]},
comps:{method:"Compare three peers using enterprise value / EBITDA and market capitalization / net income. Weight valid positive-denominator multiples by entered weights, show medians and low/base/high implied target share values from EV/EBITDA.",groups:[...Array.from({length:3},(_,i)=>["0"+(i+1)+" / PEER "+(i+1),f("xm"+i,"Market cap",[1000000,1500000,2000000][i]),f("xd"+i,"Debt",[200000,200000,300000][i]),f("xc"+i,"Cash",[100000,100000,200000][i]),f("xbe"+i,"EBITDA",[150000,160000,210000][i]),f("xni"+i,"Net income",[80000,100000,125000][i]),f("xwt"+i,"Weight",1,"x")]),["04 / TARGET",f("xtbe","Target EBITDA",180000),f("xtni","Target net income",100000),f("xtcash","Target cash",100000),f("xtdebt","Target debt",250000),f("xtshares","Diluted shares",100000,"shares")]]},
"cash-flow-indirect":{method:"Indirect operating cash flow starts from post-tax net profit and adjusts specified noncash items, gains/losses and working-capital movements. Enter positive increases of asset/liability balances, and actual cash flows in investing and financing. Reconcile opening cash to reported closing cash.",groups:[["01 / OPERATING ADJUSTMENTS",f("xprofit","Net profit after tax",150000),f("xdepr","Depreciation & amortization",40000),f("xstock","Share-based compensation",10000),f("xprov","Other noncash expense (signed)",0),f("xgain","Gain on asset disposal (loss negative)",10000),f("xar","Increase in receivables",20000),f("xinv","Increase in inventory",15000),f("xpre","Increase in prepaid expenses",5000),f("xap","Increase in payables",15000),f("xaccr","Increase in accrued liabilities",10000)],["02 / INVESTING & FINANCING",f("xcapex","Capital expenditure",60000),f("xsale","Cash proceeds from asset sales",20000),f("xotheri","Other investing cash flows (signed)",0),f("xbor","Debt proceeds",50000),f("xrepay","Debt repayments",20000),f("xissue","Equity issued",0),f("xdiv","Dividends paid",20000),f("xotherf","Other financing cash flows (signed)",0)],["03 / CASH RECONCILIATION",f("xopening","Opening cash",100000),f("xfx","FX effect on cash (signed)",0),f("xclosing","Reported closing cash",245000)]]},
"chart-maker":{method:"Two user-entered series across five consecutive periods, shown in a shared-scale line chart. Optionally index each series to 100 in period 1 for comparable relative movement. Export source values and plotted values.",groups:[...Array.from({length:5},(_,i)=>["0"+(i+1)+" / PERIOD "+(i+1),f("xa"+i,"Series A",[100,120,130,125,150][i],"value"),f("xb"+i,"Series B",[80,85,90,110,115][i],"value")])],select:true}
};
const has=id=>Object.hasOwn(defs,id);
const esc=x=>String(x).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function config(id,{field,section}){const d=defs[id];if(!d)return null;let html=d.select?'<div class="field full"><label for="xchartmode">Display scale</label><select id="xchartmode"><option value="raw">Raw values</option><option value="index">Indexed (period 1 = 100)</option></select></div><div class="field full"><label for="xchartunit">Data units</label><select id="xchartunit"><option value="number">Numeric (unit-neutral)</option><option value="money">Monetary (selected currency)</option></select></div>':"";for(const g of d.groups){html+=section(g[0]);g.slice(1).forEach((v,i)=>{if(d.date)html+='<div class="field"><label for="xdate'+i+'">Date '+(i+1)+'</label><input type="date" id="xdate'+i+'" value="'+["2024-01-01","2024-07-01","2025-01-01","2026-01-01"][i]+'" required></div>';html+=field(...v);});}return {f:'<div class="tool-form-grid">'+html+'</div>',m:d.method};}
function calculate(id,h){
 if(!has(id))return false;
 const {V,F,M,metric,results,$,download}=h;
 const fail=msg=>{results([metric("Input check","—")],msg,"CHECK INPUTS");return true;};
 const n=k=>{const e=$("#"+k);return e&&String(e.value).trim()!==""?Number(e.value):NaN;},nums=(...k)=>k.map(n),finite=xs=>xs.every(Number.isFinite),nn=xs=>xs.every(v=>v>=0),sum=xs=>xs.reduce((a,b)=>a+b,0),pct=x=>F(100*x)+"%",mul=x=>F(x)+"x",table=(hh,rr)=>'<div class="budget-table-wrap"><table class="data-table"><thead><tr>'+hh.map(v=>'<th>'+esc(v)+'</th>').join("")+'</tr></thead><tbody>'+rr.map(r=>'<tr>'+r.map(v=>'<td>'+esc(v)+'</td>').join("")+'</tr>').join("")+'</tbody></table></div>';
 const emit=(items,note)=>{results(items,note);return true;};
 if(id==="cagr"){
  const flows=Array.from({length:4},(_,i)=>({v:n("xamt"+i),date:$("#xdate"+i)?.value||""}));
  if(!flows.every(x=>Number.isFinite(x.v)&&x.date&&/^\d{4}-\d{2}-\d{2}$/.test(x.date)))return fail("Provide four valid dates and cash flows, using zero for unused flows.");
  const times=flows.map(x=>Date.parse(x.date+"T00:00:00Z"));
  if(!finite(times)||times.some((v,i)=>new Date(v).toISOString().slice(0,10)!==flows[i].date||(i&&v<=times[i-1])))return fail("Dates must be valid and strictly increasing.");
  const active=flows.filter(x=>x.v!==0);if(active.length<2||active[0].v>=0||active.at(-1).v<=0||active.some((x,i)=>i&&x.v<0&&active[i-1].v>0))return fail("Use one conventional sign change: negative contributions followed by positive receipts. Include final market value as a positive cash flow.");
  const yrs=times.map(t=>(t-times[0])/31536000000),logSum=terms=>{const m=Math.max(...terms);return m+Math.log(sum(terms.map(t=>Math.exp(t-m))));},npv=q=>logSum(flows.flatMap((x,i)=>x.v>0?[Math.log(x.v)-q*yrs[i]]:[]))-logSum(flows.flatMap((x,i)=>x.v<0?[Math.log(-x.v)-q*yrs[i]]:[]));
  let lo=-1,hi=1;while(lo>-64&&npv(lo)<0)lo*=2;while(hi<64&&npv(hi)>0)hi*=2;
  if(!(npv(lo)>=0&&npv(hi)<=0))return fail("Rate outside numerical solution range.");
  for(let i=0;i<160;i++){const m=(lo+hi)/2;if(npv(m)>0)lo=m;else hi=m;}
  const q=(lo+hi)/2,rate=Math.expm1(q),paid=-sum(flows.map(x=>Math.min(0,x.v))),got=sum(flows.map(x=>Math.max(0,x.v)));
  if(!finite([rate,paid,got,got-paid]))return fail("Results exceed numerical range.");
  return emit([metric("Annual money-weighted return",pct(rate)),metric("Total invested",M(paid)),metric("Total received",M(got)),metric("Net cash gain",M(got-paid)),metric("Elapsed years",F(yrs.at(-1)))],"Actual/365 dated cash flows. Not a time-weighted return. "+table(["Date","Cash flow","Year fraction"],flows.map((x,i)=>[x.date,M(x.v),F(yrs[i],4)])));
 }
 if(id==="dupont-roe"){
  const [r,b,p,a,ao,ac,eo,ec]=nums("xrev","xebit","xebt","xpat","xao","xac","xeo","xec"),av=ao/2+ac/2,eq=eo/2+ec/2;
  if(!finite([r,b,p,a,ao,ac,eo,ec])||r<=0||b===0||p===0||!nn([ao,ac,eo,ec])||av<=0||eq<=0)return fail("Revenue and average assets/equity must be positive; EBIT and pre-tax profit must be nonzero.");
  const factors=[a/p,p/b,b/r,r/av,av/eq],roe=a/eq;if(!finite([...factors,roe]))return fail("Results exceed numeric range.");
  return emit([metric("Five-factor ROE",pct(roe)),metric("Tax burden",mul(factors[0])),metric("Interest burden",mul(factors[1])),metric("EBIT margin",pct(factors[2])),metric("Asset turnover",mul(factors[3])),metric("Equity multiplier",mul(factors[4])),metric("Average assets",M(av)),metric("Average equity",M(eq))],"Tax burden × interest burden × EBIT margin × turnover × leverage = ROE. Negative profit factors may be difficult to interpret; reconcile net income to the same period.");
 }
 if(id==="wacc"){
  const [beta,pd,pe,pt,td,te,tt,rf,erp,kd]=nums("xbeta","xpd","xpe","xpt","xtd","xte","xtt","xrf","xerp","xkd");
  if(!finite([beta,pd,pe,pt,td,te,tt,rf,erp,kd])||pe<=0||te<=0||!nn([pd,td,pt,tt,erp,kd])||pt>100||tt>100)return fail("Equity must be positive, nonnegative debt/risk premium/debt cost, and tax rates 0–100%.");
  const un=beta/(1+(1-pt/100)*pd/pe),lev=un*(1+(1-tt/100)*td/te),ke=(rf+lev*erp)/100,af=kd/100*(1-tt/100),we=te/(te+td),wd=1-we,w=ke*we+af*wd;
  if(!finite([un,lev,ke,af,we,wd,w,te+td]))return fail("Results exceed numeric range.");
  return emit([metric("Target WACC",pct(w)),metric("Unlevered beta",F(un,4)),metric("Relevered beta",F(lev,4)),metric("Cost of equity",pct(ke)),metric("After-tax debt cost",pct(af)),metric("Equity weight",pct(we)),metric("Debt weight",pct(wd))],"Uses peer and target market-value D/E ratios; no country premium unless included in the equity risk premium.");
 }
 if(id==="comps"){
  const peers=Array.from({length:3},(_,i)=>nums("xm"+i,"xd"+i,"xc"+i,"xbe"+i,"xni"+i,"xwt"+i)),[eb,ni,c,d,s]=nums("xtbe","xtni","xtcash","xtdebt","xtshares");
  if(!finite([eb,ni,c,d,s,...peers.flat()])||!nn([eb,ni,c,d])||s<=0||peers.some(p=>!nn([p[0],p[1],p[2],p[5]])))return fail("Market cap, debt, cash, weights and target inputs must be nonnegative; shares positive. Loss-making peer metrics may be entered and are excluded.");
  const ms=peers.map(([m,d,c,b,n,w])=>({ev:m+d-c,a:b>0&&m+d-c>=0?(m+d-c)/b:null,p:n>0?m/n:null,w}));
  function stats(k){const a=ms.filter(x=>x[k]!==null&&x.w>0);if(!a.length)return null;const vals=a.map(x=>x[k]).sort((a,b)=>a-b),weight=sum(a.map(x=>x.w)),mid=Math.floor(vals.length/2);return {lo:vals[0],hi:vals.at(-1),median:vals.length%2?vals[mid]:(vals[mid-1]+vals[mid])/2,mean:sum(a.map(x=>x[k]*x.w))/weight};}
  const a=stats("a"),p=stats("p");if(!a&&!p)return fail("At least one peer with positive weight and valid denominator is needed.");
  const implied=v=>(v*eb+c-d)/s,pe=v=>v*ni/s;
  const values=[...Object.values(a||{}),...Object.values(p||{}),...Object.values(a||{}).map(implied),...Object.values(p||{}).map(pe),...ms.flatMap(x=>[x.ev,x.a??0,x.p??0])];if(!finite(values))return fail("Results exceed numerical range.");
  return emit([metric("Weighted EV/EBITDA",a?mul(a.mean):"—"),metric("Median EV/EBITDA",a?mul(a.median):"—"),metric("Weighted P/E",p?mul(p.mean):"—"),metric("Median P/E",p?mul(p.median):"—"),metric("EV/EBITDA implied price",a?M(implied(a.mean)):"—"),metric("P/E implied price",p?M(pe(p.mean)):"—")],"Excludes zero-weight peers and nonpositive denominators; EV/EBITDA also excludes negative EV. Illustrative relative valuation, not an investment recommendation."+table(["Peer","EV","EV/EBITDA","P/E","Weight"],ms.map((x,i)=>[i+1,M(x.ev),x.a===null?"N/M":mul(x.a),x.p===null?"N/M":mul(x.p),F(x.w)]))+table(["Method","Low","Weighted base","High"],[["EV/EBITDA",...["lo","mean","hi"].map(k=>a?M(implied(a[k])):"—")],["P/E",...["lo","mean","hi"].map(k=>p?M(pe(p[k])):"—")]]));
 }
 if(id==="cash-flow-indirect"){
  const v=nums("xprofit","xdepr","xstock","xprov","xgain","xar","xinv","xpre","xap","xaccr","xcapex","xsale","xotheri","xbor","xrepay","xissue","xdiv","xotherf","xopening","xfx","xclosing");
  if(!finite(v)||!nn([v[1],v[2],v[10],v[11],v[13],v[14],v[15],v[16],v[18],v[20]]))return fail("Enter all amounts. Cash balances and stated cash payment/proceeds or noncash expense amounts must be nonnegative.");
  const cfo=v[0]+v[1]+v[2]+v[3]-v[4]-v[5]-v[6]-v[7]+v[8]+v[9],cfi=-v[10]+v[11]+v[12],cff=v[13]-v[14]+v[15]-v[16]+v[17],change=cfo+cfi+cff+v[19],closing=v[18]+change,delta=v[20]-closing;
  if(!finite([cfo,cfi,cff,change,closing,delta,cfo-v[10]]))return fail("Results exceed numerical range.");
  return emit([metric("Operating cash flow",M(cfo)),metric("Investing cash flow",M(cfi)),metric("Financing cash flow",M(cff)),metric("Net change incl. FX",M(change)),metric("Calculated closing cash",M(closing)),metric("Unexplained difference",M(Math.abs(delta)<.005?0:delta),Math.abs(delta)<.005?"Reconciled":"Review input or missing cash flow"),metric("Operating free cash flow",M(cfo-v[10]),"CFO minus capex")],"Classification follows post-tax net profit with interest/tax already within operating cash flow; adjust signed other amounts according to applicable accounting policy. Positive asset increases subtract cash; liability increases add cash.");
 }
 if(id==="chart-maker"){
  const a=Array.from({length:5},(_,i)=>n("xa"+i)),b=Array.from({length:5},(_,i)=>n("xb"+i)),norm=$("#xchartmode")?.value==="index",money=$("#xchartunit")?.value==="money",rawFormat=money?M:F,plotFormat=money&&!norm?M:F,code=h.currencyCode?.()||"INR";
  if(!finite([...a,...b])||(norm&&(a[0]<=0||b[0]<=0)))return fail("Enter numeric values; indexing requires both starting values above zero.");
  const x=norm?a.map(v=>100*(v/a[0])):a,y=norm?b.map(v=>100*(v/b[0])):b;
  if(!finite([...x,...y,a.at(-1)-a[0],b.at(-1)-b[0]]))return fail("Results exceed numerical range.");
  const lo=Math.min(...x,...y),hi=Math.max(...x,...y),span=hi-lo;if(!Number.isFinite(span))return fail("Chart range too large.");
  const cx=i=>50+100*i,cy=v=>200-(span?(v-lo)/span:0.5)*160,points=v=>v.map((z,i)=>cx(i)+","+cy(z)).join(" ");
  const svg='<svg role="img" aria-label="Two-series trend chart '+(money&&!norm?code:norm?"indexed":"unit-neutral")+'" viewBox="0 0 500 245" style="width:100%;height:auto"><g stroke="currentColor" opacity=".25"><path d="M50 40H450 M50 120H450 M50 200H450"/></g><g fill="currentColor" font-size="10"><text x="5" y="43">'+esc(plotFormat(hi))+'</text><text x="5" y="203">'+esc(plotFormat(lo))+'</text>'+x.map((_,i)=>'<text x="'+cx(i)+'" y="225" text-anchor="middle">P'+(i+1)+'</text>').join("")+'</g><polyline fill="none" stroke="#2684ff" stroke-width="3" points="'+points(x)+'"/><polyline fill="none" stroke="#f59e0b" stroke-width="3" points="'+points(y)+'"/></svg>';
  const csv=["Period,Series A,Series B,Plotted A"+(norm?" (index)":"")+",Plotted B"+(norm?" (index)":""),...a.map((v,i)=>[i+1,v,b[i],x[i],y[i]].join(","))].join("\n");
  emit([metric("Series A absolute change",rawFormat(a.at(-1)-a[0])),metric("Series B absolute change",rawFormat(b.at(-1)-b[0])),metric("Scale",norm?"Index = 100":money?code:"Raw numeric values")],"<p>Blue = Series A; amber = Series B. "+(money?(norm?"Source amounts in "+code+"; plotted index is unitless.":"Monetary denomination: "+code+"."):"User-defined numeric values.")+"</p>"+svg+table(["Period","A","B","Plotted A","Plotted B"],a.map((v,i)=>[i+1,rawFormat(v),rawFormat(b[i]),plotFormat(x[i]),plotFormat(y[i])]))+'<div class="tool-actions"><button id="advAnalysisExport" class="button button-secondary button-small">Export series CSV ↓</button></div>');
  $("#advAnalysisExport")?.addEventListener("click",()=>download("multi-series.csv",csv,"text/csv"));return true;
 }
 return false;
}
root.FCH_ADV_ANALYSIS={has,config,calculate};
})(typeof window!=="undefined"?window:globalThis);
