/* FincraftHub desktop sidebar collapse. Mobile drawer remains on the existing app handler. */
(()=>{
 const button=document.getElementById("sidebarToggle");
 if(!button)return;
 const isMobile=()=>window.matchMedia("(max-width: 880px)").matches;
 const update=()=>{
  const mobile=isMobile();
  const collapsed=document.body.classList.contains("sidebar-collapsed");
  if(mobile){
   button.textContent="☰";
   button.setAttribute("aria-label",document.body.classList.contains("sidebar-open")?"Close navigation":"Open navigation");
   button.setAttribute("aria-expanded",document.body.classList.contains("sidebar-open")?"true":"false");
  }else{
   button.textContent=collapsed?"›":"‹";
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
