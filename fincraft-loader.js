(()=>{
  if(window.__FCH_FINCRAFT_LOADING__)return;
  window.__FCH_FINCRAFT_LOADING__=true;
  Promise.all(["fincraft-part-00.txt","fincraft-part-01.txt","fincraft-part-02.txt","fincraft-part-03.txt"].map(async path=>{
    const response=await fetch(path,{cache:"force-cache"});
    if(!response.ok)throw new Error("FincraftHub module could not load: "+path);
    return response.text();
  })).then(parts=>{
    const script=document.createElement("script");
    script.textContent=parts.join("");
    document.head.appendChild(script);
    const platform=document.createElement("script");
    platform.src="fincraft-platform.js";
    platform.onerror=()=>console.error("FincraftHub platform module could not load.");
    document.body.appendChild(platform);
  }).catch(error=>{
    console.error("FincraftHub failed to initialise",error);
    const main=document.querySelector("#mainContent");
    if(main)main.innerHTML='<div class="empty-state"><strong>Workspace unavailable.</strong>Refresh the page to try again.</div>';
  });
})();
