/* FincraftHub desktop sidebar collapse. Mobile drawer remains on the existing app handler. */
(()=>{
 const button=document.getElementById("sidebarToggle");
 if(!button)return;
 const isMobile=()=>window.matchMedia("(max-width: 900px)").matches;
 const update=()=>{
  const mobile=isMobile();
  const collapsed=document.body.classList.contains("sidebar-collapsed");
  if(mobile){
   button.innerHTML='<svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>';
   button.setAttribute("aria-label",document.body.classList.contains("sidebar-open")?"Close navigation":"Open navigation");
   button.setAttribute("aria-expanded",document.body.classList.contains("sidebar-open")?"true":"false");
  }else{
   button.innerHTML=collapsed?'<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>':'<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>';
   button.setAttribute("aria-label",collapsed?"Expand navigation":"Collapse navigation");
   button.setAttribute("aria-expanded",collapsed?"false":"true");
  }
  button.setAttribute("aria-controls","sidebar");
 };
 button.addEventListener("click",event=>{
  if(isMobile())return;
  event.preventDefault();
  event.stopPropagation();
  document.body.classList.toggle("sidebar-collapsed");
  update();
 });
 window.addEventListener("resize",()=>{
  if(isMobile())document.body.classList.remove("sidebar-collapsed");
  else document.body.classList.remove("sidebar-open");
  update();
 });
 const observer=new MutationObserver(update);
 observer.observe(document.body,{attributes:true,attributeFilter:["class"]});
 update();
})();
