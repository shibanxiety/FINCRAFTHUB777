(function(){
"use strict";
const $=s=>document.querySelector(s);
const code=()=>$("#fchCurrency")?.value||"INR";
const locale=c=>window.FCH_CURRENCY?.choices[c]?.[1]||"en-IN";
const numeric=(n,c,style=2)=>{
 if(!Number.isFinite(n))throw Error("A result is outside the supported range. Check the inputs before export.");
 const text=n.toLocaleString(locale(c),{minimumFractionDigits:style===2?2:0,maximumFractionDigits:style===2?2:12});
 return {text,num:n,style};
};
function cell(text,c){
 const symbol=window.FCH_CURRENCY.symbol(c);
 const raw=text.startsWith(symbol)?text.slice(symbol.length).trim():text;
 const group=new Intl.NumberFormat(locale(c)).formatToParts(100000).find(t=>t.type==="group")?.value;
 const clean=group?raw.replaceAll(group,""):raw;
 if(!/^[+-]?(?:0|[1-9]\d*)(?:\.\d+)?%?$/.test(clean)||clean.replace(/\D/g,"").length>15)return text;
 const pct=clean.endsWith("%");
 return {text,num:pct?Number(clean.slice(0,-1))/100:Number(clean),style:pct?3:clean.includes(".")?5:4};
}
function sections(panel,c){
 const rows=Array.from(panel.querySelectorAll(".result-metric"),m=>[
  m.querySelector("small").textContent,cell(m.querySelector("strong").textContent,c),m.querySelector("em")?.textContent||""
 ]);
 const list=[{title:"Results",head:["Measure","Value","Detail"],rows}];
 const note=panel.querySelector(".result-note").cloneNode(true);
 note.querySelectorAll("svg,button,.tool-actions,style").forEach(e=>e.remove());
 note.querySelectorAll("br").forEach(e=>e.replaceWith("\n"));
 for(const table of note.querySelectorAll("table")){
  const head=Array.from(table.rows[0].cells,t=>t.textContent.trim());
  const label=table.parentElement.previousElementSibling;
  const title=label?.matches("h3,h4")?label.textContent:"Schedule "+list.length;
  if(label?.matches("h3,h4"))label.remove();
  const data=Array.from(table.rows).slice(1).map(tr=>Array.from(tr.cells,(td,i)=>{
   const t=td.textContent.trim();
   return i===0||/reference|party|invoice id|account name|date|description|identifier|category/i.test(head[i])?t:cell(t,c)
  }));
  list.push({title,head,rows:data});table.remove()
 }
 if(note.textContent.trim())list.push({title:"Working notes",head:["Explanation"],rows:note.textContent.trim().split("\n").filter(Boolean).map(t=>[t])});
 return list;
}
function mount(panel,id,c,data){
 const custom=id==="custom-formula",model=["three-statement","cost-sheet"].includes(id);
 const bar=document.createElement("div");
 bar.className="report-actions";
 const msg=document.createElement("small");msg.setAttribute("role","status");
 const opts=model?window.FCH_MODELS.options(c):null;
 const d=document.createElement("details"),heading=document.createElement("summary");
 heading.textContent=model?"Export settings · "+c:"Report details";
 const fields=opts?.box||document.createElement("div");
 fields.className="report-settings";
 function field(label,type){
  const box=document.createElement("label"),el=document.createElement("input");
  el.type=type;box.append(label,el);fields.append(box);return el
 }
 const company=field("Company or client name (optional)","text");company.maxLength=100;
 const logo=field("Company logo (optional)","file");logo.accept="image/png,image/jpeg";
 const period=model?null:field("Period ending (optional)","date");
 const review=model?field("Include filing review appendix","checkbox"):null;
 d.append(heading,fields);bar.append(d);
 for(const [type,label] of [["pdf","Export PDF"],["xlsx","Export Excel"]]){
  const btn=document.createElement("button");btn.type="button";btn.textContent=label;
  btn.onclick=async()=>{
   try{
    if(!bar.isConnected)return;
    if(model)d.open=true;
    const opt=opts?.read();if(model&&!opt)return;
    const date=new Date().toISOString().slice(0,10);
    const title=custom?data.name||"Custom formula":$(".tool-title-row h1").textContent;
    const mode=$("#fchMethodMode")?.value==="advanced"?"Advanced":"Simple";
    const unit=id==="chart-maker"&&$("#chartUnit,#xchartunit")?.value!=="money"?"Unit-neutral":c;
    const status=custom?"":panel.querySelector(".results-head span").textContent;
    const report={title,id,date,code:c,company:company.value.trim(),end:opt?.end||period?.value,
     advanced:mode==="Advanced",unit:custom?data.unit:unit,sections:[],opt,
     warning:/GAP|CHECK|REVIEW|UNRECONCILED|MISMATCH|SHORTFALL/i.test(status)?status:""};
    if(model){
     const schedules=window.FCH_MODELS.build(id,opt,data,n=>numeric(n,c));
     report.sections=schedules.filter(s=>s.title!=="Filing review"||review.checked);
     const metrics=sections(panel,c)[0].rows;
     if(id==="cost-sheet"){
      const flat=report.sections[0];
      const units=metrics.filter(([label])=>/unit|margin/i.test(label)).map(row=>row.slice(0,2));
      if(units.length)report.sections.splice(1,0,{title:"Unit economics",head:["Measure","Value"],rows:units});
      flat.rows=flat.rows.map(([key,v])=>[key==="Administration allocated by model"?"Administrative overheads":key,v]);
     }else{
      const extra=metrics.filter(([label])=>/EBITDA|Five-year/.test(label));
      if(extra.length)report.sections.splice(3,0,{title:"Forecast summary",head:["Measure","Value","Detail"],rows:extra});
     }
    }else if(custom){
     report.sections.push({title:"Formula result",head:["Description","Value"],rows:[["Expression",data.expression],["Result",numeric(data.result,c,5)],["Unit",data.unit||"—"],...Object.entries(data.values).map(([key,v])=>[key,numeric(v,c,5)])]});
    }else{
     const svg=panel.querySelector(".result-note svg[viewBox]");
     if(svg&&["break-even","chart-maker"].includes(id)){
      const graph=svg.cloneNode(true);
      for(const el of [graph,...graph.querySelectorAll("*")]){
       if(!/^(svg|g|text|line|polyline|circle|polygon|rect|path)$/i.test(el.tagName)){el.remove();continue}
       for(const a of [...el.attributes])if(!/^(viewBox|x|y|x1|y1|x2|y2|width|height|class|cx|cy|r|d|points|stroke|stroke-width|fill|stroke-dasharray|font-size|opacity|text-anchor)$/i.test(a.name)||/url\(/i.test(a.value))el.removeAttribute(a.name);
      }
      report.figure=graph.outerHTML;
     }
     report.sections.push(...sections(panel,c));
     if(id==="chart-maker"&&data)report.sections.push({title:"Chart data",head:["Category","Value"],rows:data.map(r=>[r.label,numeric(r.value,c,5)])});
    }
    msg.textContent="Preparing "+(type==="pdf"?"PDF":"workbook")+"…";btn.disabled=true;
    if(logo.files[0])report.logo=await window.FCH_FILES.logo(logo.files[0]);
    if(!bar.isConnected)return;
    await window.FCH_FILES.output(report,type,()=>bar.isConnected);
    msg.textContent="";
   }catch(e){msg.textContent=e.message||"Could not export. Check the report and try again."}
   finally{btn.disabled=false}
  };
  bar.append(btn);
 }
 bar.append(msg);
 if(custom)panel.after(bar);else panel.querySelector(".results-head").after(bar);
}
function formatInput(input){
 const wrap=input.parentElement;
 if(!wrap?.classList.contains("grouped-input"))return;
 const span=wrap.lastElementChild;
 const m=/^(-?)(\d{4,})(\.\d+)?$/.exec(input.value);
 span.textContent=m?m[1]+BigInt(m[2]).toLocaleString(locale(code()))+(m[3]||""):"";
 wrap.classList.toggle("grouped",!!m);
}
function prepare(){
 for(const el of document.querySelectorAll('#toolForm input[type="number"],.formula-variables input[type="number"]')){
  if(!el.parentElement.classList.contains("grouped-input")){
   const wrap=document.createElement("span"),face=document.createElement("span");
   wrap.className="grouped-input";face.setAttribute("aria-hidden","true");
   el.before(wrap);wrap.append(el,face)
  }
  formatInput(el)
 }
}
document.addEventListener("focusout",e=>{if(e.target.type==="number")formatInput(e.target)});
document.addEventListener("change",e=>{if(e.target.id==="fchCurrency")queueMicrotask(prepare)});
new MutationObserver(entries=>{
 if(entries.some(e=>Array.from(e.addedNodes).some(n=>n.nodeType===1&&(n.matches('input[type="number"]')||n.querySelector('input[type="number"]')))))prepare()
}).observe($("#mainContent"),{subtree:true,childList:true});
window.FCH_REPORTS={mount};
})();
