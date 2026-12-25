(()=>{
 if(window.__FCH_FINCRAFT_LOADING__)return;
 window.__FCH_FINCRAFT_LOADING__=true;
 const parts=["fincraft-expansion.js","fincraft-currency.js","fincraft-demand.js","fincraft-advanced.js","fincraft-advanced-accounting.js","fincraft-advanced-planning.js","fincraft-advanced-analysis.js","fincraft-formula.js","fincraft-part-00.txt","fincraft-part-01.txt","fincraft-part-02.txt","fincraft-part-03.txt","fincraft-part-04.txt"];
 const loadScript=(src,id)=>new Promise(resolve=>{
  if(id&&document.getElementById(id)){resolve(true);return}
  const s=document.createElement("script");if(id)s.id=id;s.src=src;
  s.onload=()=>resolve(true);s.onerror=()=>resolve(false);document.head.appendChild(s);
 });
 const start=async()=>{
  try{
   const responses=await Promise.all(parts.map(path=>fetch(new URL(path,document.baseURI),{cache:"no-cache"})));
   const bad=responses.findIndex(r=>!r.ok);
   if(bad>=0)throw new Error("Finance module file unavailable: "+parts[bad]+" ("+responses[bad].status+")");
   const source=(await Promise.all(responses.map(r=>r.text()))).join("");
   const app=document.createElement("script");app.id="fch-finance-app";app.textContent=source;document.head.appendChild(app);
   if(!window.FCH_APP_READY)throw new Error("Finance workspace did not initialise. Check the browser console for the first script error.");
   if(!window.supabase||typeof window.supabase.createClient!=="function"){
    await loadScript("https://unpkg.com/@supabase/supabase-js@2","fch-supabase-fallback");
   }
   if(window.supabase&&typeof window.supabase.createClient==="function"){
    const ok=await loadScript("fincraft-platform.js","fch-platform-app");
    if(!ok)throw new Error("Account and calendar connection script could not load.");
   }else{
    window.FCH_PLATFORM_UNAVAILABLE=true;
    const note=document.createElement("div");note.className="platform-unavailable";note.textContent="Account sync is temporarily unavailable. Your calculators still work locally; open ReguCalendar in its separate app.";
    document.querySelector(".main-content")?.prepend(note);
    console.warn("FincraftHub account/calendar services could not load the Supabase client.");
   }
  }catch(error){
   console.error("FincraftHub initialisation failed:",error);
   const main=document.querySelector("#mainContent");
   if(main)main.innerHTML='<div class="workspace-error"><strong>Workspace could not start.</strong><span>'+String(error.message||error).replace(/[&<>]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[c]))+'</span><button type="button" onclick="location.reload()">RELOAD WORKSPACE</button></div>';
  }
 };
 start();
})();