import { animate } from "https://cdn.jsdelivr.net/npm/motion@12.23.24/+esm";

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
search:'<path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/>',
database:'<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/>'
};
const TOOLS={
"break-even":["target","red"],dcf:["chart-no-axes-combined","red"],"budget-actual":["clipboard-list","blue"],ratios:["scale","violet"],"cost-sheet":["receipt-text","orange"],"chart-maker":["chart-column","green"],"npv-irr":["trending-up","green"],depreciation:["landmark","slate"],emi:["wallet","blue"],"material-variance":["package","orange"],forecast:["chart-spline","violet"],wacc:["scale","red"],"three-statement":["landmark","blue"],"working-capital":["droplet","cyan"],scenario:["sliders-horizontal","purple"],comps:["landmark","slate"],gst:["receipt-text","red"],inventory:["boxes","green"],"labour-variance":["users","orange"],mis:["file-chart-column","purple"]};
const CAT={Accounting:"landmark",Costing:"receipt-text","FP&A":"chart-no-axes-combined",Valuation:"scale","Data Studio":"database"};
const PAGE={overview:"chart-no-axes-combined",tools:"calculator",saved:"wallet",calendar:"calendar-days"};
const svg=(name,cls="")=>'<svg class="fch-lucide '+cls+'" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(ICONS[name]||ICONS.calculator)+'</svg>';
const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const bound=new WeakSet();let lastView=null;
const spring={type:"spring",stiffness:380,damping:23,mass:.65};
function decorate(root){
 root.querySelectorAll("[data-tool-id]").forEach(el=>{
  const id=el.dataset.toolId,meta=TOOLS[id];if(!meta)return;
  const tone=meta[1];
  el.classList.add("fch-tool-tone-"+tone);
  const mark=el.querySelector(".tool-glyph,.rail-shortcut-icon");
  if(mark&&mark.dataset.fchIcon!==id){mark.innerHTML=svg(meta[0]);mark.dataset.fchIcon=id;}
 });
 root.querySelectorAll(".workbench-card[data-category]").forEach(el=>{
  const name=el.dataset.category;if(!CAT[name])return;
  const mark=el.querySelector(".workbench-icon");if(mark&&mark.dataset.fchIcon!==name){mark.innerHTML=svg(CAT[name]);mark.dataset.fchIcon=name;}
 });
 document.querySelectorAll(".sidebar .nav-item").forEach(el=>{
  const mark=el.querySelector(".nav-icon");if(!mark)return;
  const name=el.dataset.category?CAT[el.dataset.category]:PAGE[el.dataset.page];
  if(name&&mark.dataset.fchIcon!==name){mark.innerHTML=svg(name);mark.dataset.fchIcon=name;}
 });
 root.querySelectorAll(".tool-card,.workbench-card,.rail-shortcut").forEach(bindMotion);
 const view=root.firstElementChild;
 if(view&&view!==lastView){lastView=view;if(!reduced)animate(view,{opacity:[0,1],y:[13,0]},{duration:.42,ease:[.2,.8,.2,1]});}
}
function reset(el){
 if(reduced)return;
 animate(el,{y:0,scale:1},{...spring});
 const mark=el.querySelector(".tool-glyph svg,.rail-shortcut-icon svg,.workbench-icon svg");
 if(mark)animate(mark,{y:0,rotate:0,scale:1},{...spring,stiffness:300});
}
function bindMotion(el){
 if(bound.has(el))return;bound.add(el);
 el.addEventListener("pointerenter",()=>{
  if(reduced)return;
  animate(el,{y:-5,scale:1.008},{...spring});
  const mark=el.querySelector(".tool-glyph svg,.rail-shortcut-icon svg,.workbench-icon svg");
  if(mark)animate(mark,{y:-4,rotate:[0,-7,2,0],scale:[1,1.12,1.04]},{...spring,stiffness:460});
 });
 el.addEventListener("pointerleave",()=>reset(el));
 el.addEventListener("focus",()=>{if(!reduced)animate(el,{y:-3,scale:1.004},{...spring})});
 el.addEventListener("blur",()=>reset(el));
 el.addEventListener("pointerdown",()=>{if(!reduced)animate(el,{scale:.985},{duration:.1})});
 el.addEventListener("pointerup",()=>{if(!reduced)animate(el,{scale:1.008},{...spring})});
}
const root=document.querySelector("#mainContent");
if(root){new MutationObserver(()=>requestAnimationFrame(()=>decorate(root))).observe(root,{childList:true,subtree:true});decorate(root);}
document.querySelectorAll(".sidebar .nav-item").forEach(el=>{
 if(bound.has(el))return;bound.add(el);
 el.addEventListener("pointerenter",()=>{if(!reduced)animate(el,{x:3},{duration:.18})});
 el.addEventListener("pointerleave",()=>{if(!reduced)animate(el,{x:0},{duration:.2})});
});
window.FCH_MOTION_READY=true;