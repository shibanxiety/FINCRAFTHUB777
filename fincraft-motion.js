/* Local Web Animations; no network dependency for core icons or motion. */

const ICONS={
target:'<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
"chart-no-axes-combined":'<path d="M12 16v5"/><path d="M16 14.639V21"/><path d="M20 10.656V21"/><path d="m22 3-8.646 8.646a.5.5 0 0 1-.708 0L9.354 8.354a.5.5 0 0 0-.707 0L2 15"/><path d="M4 18.463V21"/><path d="M8 14.656V21"/>',
"clipboard-list":'<rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4"/><path d="M12 16h4"/><path d="M8 11h.01"/><path d="M8 16h.01"/>',
scale:'<path d="M12 3v18"/><path d="m19 8 3 8a5 5 0 0 1-6 0zV7"/><path d="M3 7h1a17 17 0 0 0 8-2 17 17 0 0 0 8 2h1"/><path d="m5 8 3 8a5 5 0 0 1-6 0zV7"/><path d="M7 21h10"/>',
"receipt-text":'<path d="M13 16H8"/><path d="M14 8H8"/><path d="M16 12H8"/><path d="M4 3a1 1 0 0 1 1-1 1.3 1.3 0 0 1 .7.2l.933.6a1.3 1.3 0 0 0 1.4 0l.934-.6a1.3 1.3 0 0 1 1.4 0l.933.6a1.3 1.3 0 0 0 1.4 0l.933-.6a1.3 1.3 0 0 1 1.4 0l.934.6a1.3 1.3 0 0 0 1.4 0l.933-.6A1.3 1.3 0 0 1 19 2a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1 1.3 1.3 0 0 1-.7-.2l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.934.6a1.3 1.3 0 0 1-1.4 0l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-1.4 0l-.934-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-.7.2 1 1 0 0 1-1-1z"/>',
"chart-column":'<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
"trending-up":'<path d="M16 7h6v6"/><path d="m22 7-8.5 8.5-5-5L2 17"/>',
landmark:'<path d="M10 18v-7"/><path d="M11.119 2.205a2 2 0 0 1 1.762 0l7.84 3.846A.5.5 0 0 1 20.5 7h-17a.5.5 0 0 1-.22-.949z"/><path d="M14 18v-7"/><path d="M18 18v-7"/><path d="M3 22h18"/><path d="M6 18v-7"/>',
wallet:'<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
package:'<path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"/><path d="M12 22V12"/><polyline points="3.29 7 12 12 20.71 7"/><path d="m7.5 4.27 9 5.15"/>',
"chart-spline":'<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M7 16c.5-2 1.5-7 4-7 2 0 2 3 4 3 2.5 0 4.5-5 5-7"/>',
droplet:'<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5S5 13 5 15a7 7 0 0 0 7 7"/>',
"sliders-horizontal":'<path d="M10 5H3"/><path d="M12 19H3"/><path d="M14 3v4"/><path d="M16 17v4"/><path d="M21 12h-9"/><path d="M21 19h-5"/><path d="M21 5h-7"/><path d="M8 10v4"/><path d="M8 12H3"/>',
boxes:'<path d="M2.97 12.92A2 2 0 0 0 2 14.63v3.24a2 2 0 0 0 .97 1.71l3 1.8a2 2 0 0 0 2.06 0L12 19v-5.5l-5-3z"/><path d="m7 16.5-4.74-2.85"/><path d="m7 16.5 5-3"/><path d="M7 16.5v5.17"/><path d="M12 13.5V19l3.97 2.38a2 2 0 0 0 2.06 0l3-1.8a2 2 0 0 0 .97-1.71v-3.24a2 2 0 0 0-.97-1.71L17 10.5z"/><path d="m17 16.5-5-3"/><path d="m17 16.5 4.74-2.85"/><path d="M17 16.5v5.17"/><path d="M7.97 4.42A2 2 0 0 0 7 6.13v4.37l5 3 5-3V6.13a2 2 0 0 0-.97-1.71l-3-1.8a2 2 0 0 0-2.06 0z"/><path d="M12 8 7.26 5.15"/><path d="m12 8 4.74-2.85"/><path d="M12 13.5V8"/>',
users:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><path d="M16 3.128a4 4 0 0 1 0 7.744"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><circle cx="9" cy="7" r="4"/>',
"file-chart-column":'<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/><path d="M8 18v-1"/><path d="M12 18v-6"/><path d="M16 18v-3"/>',
"calendar-days":'<path d="M8 2v3"/><path d="M16 2v3"/><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/><path d="M8 13h.01"/><path d="M12 13h.01"/><path d="M16 13h.01"/><path d="M8 17h.01"/><path d="M12 17h.01"/><path d="M16 17h.01"/>',
calculator:'<rect width="16" height="20" x="4" y="2" rx="2"/><line x1="8" x2="16" y1="6" y2="6"/><line x1="16" x2="16" y1="14" y2="18"/><path d="M16 10h.01M12 10h.01M8 10h.01M12 14h.01M8 14h.01M12 18h.01M8 18h.01"/>',
chevron:'<path d="m9 18 6-6-6-6"/>',
"bank-check":'<path d="M3 8h18M3 8l9-5 9 5M5 10v7M9 10v7M3 21h8"/><path d="m13 17 2 2 5-5"/>',
"tree-analysis":'<rect x="9" y="2" width="6" height="6" rx="1"/><path d="M12 8v4M4 12h16M4 12v3M20 12v3"/><rect x="1" y="15" width="6" height="6" rx="1"/><rect x="17" y="15" width="6" height="6" rx="1"/>',
"cash-flow":'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M8 9h8m-3-3 3 3-3 3M16 15H8m3 3-3-3 3-3"/>',
search:'<path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/>',
database:'<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/>',
"discount-cash":'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2M4 15l-2 3 4 1M16 5l4-1-1 4"/>',
"depreciation-step":'<path d="M3 4h6v5h6v5h6v7M3 21h18M3 4v17M12 13l4 4h3"/>',
"loan-calendar":'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18M8 14h8M8 17h5"/>',
"material-delta":'<path d="M3 7l6-3 6 3-6 3-6-3zm0 0v7l6 3 6-3V7M9 10v7M16 18h5m-2-2 2 2-2 2"/>',
"cost-capital":'<circle cx="12" cy="12" r="9"/><path d="M12 3v9h9M12 12l-6 6"/>',
"statement-stack":'<rect x="3" y="4" width="12" height="15" rx="2"/><path d="M7 8h4M7 12h4M7 16h4M17 7h2a2 2 0 0 1 2 2v11a1 1 0 0 1-1 1H8"/>',
"working-cycle":'<path d="M20 8a8 8 0 0 0-14-2L3 9m0-5v5h5M4 16a8 8 0 0 0 14 2l3-3m0 5v-5h-5"/><circle cx="12" cy="12" r="2"/>',
"peer-compare":'<path d="M3 20h18M5 20V10h4v10M10 20V6h4v14M15 20V3h4v17M7 6l3-3"/>',
"tax-receipt":'<path d="M5 3h14v18l-3-2-4 2-4-2-3 2V3zM9 15l6-6"/><circle cx="9" cy="9" r="1.5"/><circle cx="15" cy="15" r="1.5"/>',
"labour-clock":'<circle cx="8" cy="7" r="3"/><path d="M2 19v-2a5 5 0 0 1 5-5h1"/><circle cx="16.5" cy="16.5" r="5.5"/><path d="M16.5 13v4h3"/>',
"growth-percent":'<path d="M3 20h18M5 16l5-5 4 3 6-8m-4 0h4v4M7 7l4-4"/><circle cx="5" cy="5" r="1.5"/><circle cx="11" cy="7" r="1.5"/>',
"order-cycle":'<path d="M4 8l8-4 8 4-8 4-8-4zm0 0v9l8 4 8-4V8M12 12v9M4 4l-2 2m0-5v5h5"/>',
"aging-clock":'<path d="M4 3h12v9M4 3v17h7M8 7h4M8 11h3"/><circle cx="16.5" cy="16.5" r="5.5"/><path d="M16.5 13v4h3"/>',
"reconcile-list":'<rect x="3" y="4" width="7" height="16" rx="1"/><rect x="14" y="4" width="7" height="16" rx="1"/><path d="M5 8h3M5 12h3M16 8h3M16 12h3M8 16h8m-2-2 2 2-2 2"/>',
"prepaid-months":'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18M7 14h4v4H7zM14 14h4M14 18h4"/>',
"forecast-calendar":'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18M7 18l3-4 3 2 4-4"/>',
"formula-fx":'<path d="M12 4H9a3 3 0 0 0-3 3v10a3 3 0 0 1-3 3M3 11h8M14 12l7 8M21 12l-7 8"/>'

};
const TOOLS={"break-even":["target","slate"],"dcf":["discount-cash","slate"],"budget-actual":["clipboard-list","slate"],"ratios":["scale","slate"],"cost-sheet":["receipt-text","slate"],"chart-maker":["chart-column","slate"],"npv-irr":["trending-up","slate"],"depreciation":["depreciation-step","slate"],"emi":["loan-calendar","slate"],"material-variance":["material-delta","slate"],"forecast":["chart-spline","slate"],"wacc":["cost-capital","slate"],"three-statement":["statement-stack","slate"],"working-capital":["working-cycle","slate"],"scenario":["sliders-horizontal","slate"],"comps":["peer-compare","slate"],"gst":["tax-receipt","slate"],"inventory":["boxes","slate"],"labour-variance":["labour-clock","slate"],"bank-reconciliation":["bank-check","slate"],"dupont-roe":["tree-analysis","slate"],"cagr":["growth-percent","slate"],"eoq":["order-cycle","slate"],"cash-flow-indirect":["cash-flow","slate"],"mis":["file-chart-column","slate"],"invoice-aging":["aging-clock","slate"],"csv-exception-review":["reconcile-list","slate"],"prepaid-rollforward":["prepaid-months","slate"],"cash-forecast-13":["forecast-calendar","slate"],"custom-formula":["formula-fx","slate"]};
const CAT={Accounting:"landmark",Costing:"receipt-text","FP&A":"chart-no-axes-combined",Valuation:"scale","Data Studio":"database"};
const PAGE={overview:"chart-no-axes-combined",tools:"calculator",saved:"wallet",calendar:"calendar-days"};
const svg=(name,cls="")=>'<svg class="fch-lucide '+cls+'" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(ICONS[name]||ICONS.calculator)+'</svg>';
const reducedMotion=window.matchMedia("(prefers-reduced-motion: reduce)");
let lastView=null, queued=false;
const svgIconFor=(selector,el,name,key)=>{
 const mark=el.querySelector(selector);
 if(mark&&mark.dataset.fchIcon!==key){
  mark.innerHTML=svg(name);
  mark.dataset.fchIcon=key;
 }
};
function decorate(root){
 root.querySelectorAll(".tool-card[data-tool-id],.tool-card.coming-soon,.rail-shortcut[data-tool-id]").forEach(el=>{
  const id=el.dataset.toolId||"unknown";
  const fallback=Object.keys(CAT).find(name=>el.classList.contains("tool-card-"+name.toLowerCase().replace(/[^a-z0-9]+/g,"-")));
  const meta=TOOLS[id]||[CAT[fallback]||"calculator","slate"];
  el.classList.add("fch-tool-tone-"+meta[1]);
  svgIconFor(".tool-glyph,.rail-shortcut-icon",el,meta[0],id+"-"+meta[0]);
  svgIconFor(".tool-open-mark",el,"chevron","chevron");
 });
 root.querySelectorAll(".tool-title-row[data-tool-identity]").forEach(el=>{
  const id=el.dataset.toolIdentity;
  svgIconFor(".tool-title-glyph",el,(TOOLS[id]||["calculator"])[0],id+"-detail");
 });
 root.querySelectorAll(".workbench-card[data-category]").forEach(el=>{
  const name=el.dataset.category;
  svgIconFor(".workbench-icon",el,CAT[name]||"calculator",name);
  svgIconFor(".workbench-arrow",el,"chevron","chevron");
 });
 document.querySelectorAll(".sidebar .nav-item").forEach(el=>{
  const name=el.dataset.category?CAT[el.dataset.category]:PAGE[el.dataset.page];
  if(name)svgIconFor(".nav-icon",el,name,name);
 });
 const view=root.firstElementChild;
 if(view&&view!==lastView){
  lastView=view;
  if(!reducedMotion.matches&&typeof view.animate==="function") {
   view.animate([{opacity:.72,transform:"translateY(7px)"},{opacity:1,transform:"translateY(0)"}],
     {duration:260,easing:"cubic-bezier(.2,.75,.25,1)"});
  }
 }
}
const root=document.getElementById("mainContent");
if(root){
 const schedule=()=>{if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;decorate(root)})}};
 new MutationObserver(schedule).observe(root,{childList:true,subtree:true});
 decorate(root);
}
window.FCH_MOTION_READY=true;
