// PDF generation is lazy, same-origin and entirely client-side.
(function(){
"use strict";
let loaded;
function script(src){
 return new Promise((resolve,reject)=>{
  const el=document.createElement("script");
  el.src=src;el.onload=resolve;el.onerror=()=>reject(Error("PDF components could not load. Reconnect and try again."));
  document.head.append(el);
 });
}
const ink="#172D42",muted="#526577",teal="#07665F",pale="#E7F4F0";
const clean=value=>String(value?.text??value??"").replaceAll("৳","BDT ").replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,"");
const money=v=>typeof v?.num==="number";
function definition(r){
 const model=!!r.opt, cost=r.id==="cost-sheet", forecast=r.id==="three-statement";
 const wide=r.sections.some(s=>s.head.length>=5);
 const span=wide?760:513;
 const content=[],styles=window.FCH_FILES;
 const period=r.period;
 const compact=cost&&r.advanced;
 const identity=r.company||"FincraftHub";
 const lead={stack:[
  ...(r.company?[{text:clean(identity),fontSize:13,bold:true,color:teal,margin:[0,0,0,8]}]:[]),
  {text:clean(r.title),fontSize:23,bold:true,lineHeight:1.06},
  {text:period,color:muted,fontSize:10.5,margin:[0,6,0,0]}
 ]};
 content.push({columns:r.logo?[{width:86,image:r.logo,fit:[70,52]},lead]:[lead],margin:[0,0,0,16]});
 if(r.warning)content.push({text:clean(r.warning),color:"#8A410B",bold:true,margin:[0,0,0,10]});
 function table(s,keys,heading,continued){
  const count=keys.length,detail=s.title==="Filing review",dense=count>=5||detail;
  const headingRow=heading?[
    [{text:heading,colSpan:count,fontSize:14,color:teal,bold:true,margin:[0,0,0,5]},...keys.slice(1).map(()=>({text:""}))]
  ]:[];
  const hr=headingRow.length,first=hr+1;
  const numeric=keys.map(k=>s.rows.some(row=>money(row[k])));
  const widths=keys.map(()=>'*');
  const avail=span-14*count;
  if(count===2)widths[0]=Math.round(avail*(detail?.22:.61));
  if(count===3&&s.title==="Results"){widths[0]="36%";widths[1]="28%"}
  if(count>=5)widths[0]=Math.round(avail*.24);
  const header=keys.map((k,j)=>({
   text:clean(s.head[k]),alignment:numeric[j]?"right":"left",color:muted,bold:true,fontSize:dense?8.6:9.5
  }));
  const body=[...headingRow,header];
  const ranks=[];
  for(const row of s.rows){
   const rank=styles.rank(row[0],s);
   ranks[body.length]=rank;
   body.push(keys.map((k,j)=>{
    const v=row[k],isNum=money(v);
    let label=clean(v);
    if(model&&isNum&&v.num<0&&label.startsWith("-"))label="("+label.slice(1)+")";
    const max=count>=5?17:count===3?21:29;
    const fontSize=dense?9.4:compact?10.2:cost?11:10.5;
    if(!isNum)label=label.replace(/(\S{16})(?=\S)/gu,"$1\u200b");
    return {text:label,bold:!!rank,alignment:isNum?"right":"left",
     fontSize:isNum?Math.min(fontSize,Math.max(7,fontSize*max/label.length)):fontSize,
     color:rank===2?teal:j>0&&!isNum?muted:ink,fillColor:rank===2?pale:null,
     margin:j===0&&cost&&!rank?[8,0,0,0]:[0,0,0,0]};
   }));
  }
  const layout={
   hLineWidth:i=>i===first?1:ranks[i]?0.65:0,
   hLineColor:i=>i===first?teal:"#AAC1C3",vLineWidth:()=>0,
   paddingLeft:()=>7,paddingRight:()=>7,
   paddingTop:i=>i<hr?0:compact?3.4:dense?5:cost?7:6,
   paddingBottom:i=>i<hr?2:compact?3.4:dense?5:cost?7:6
  };
  content.push({table:{headerRows:first,keepWithHeaderRows:1,dontBreakRows:true,widths,body},layout,
   margin:[0,0,0,14],...(continued?{pageBreak:"before"}:{})});
 }
 let index=0;
 for(const s of r.sections){
  if(!s.rows.length)continue;
  const review=s.title==="Filing review";
  const head=(cost&&index===0)||s.title==="Results"||s.title==="Formula result"?"":s.title;
  if(s.title==="Working notes"){
   const text=s.rows.map(row=>clean(row[0])).join("\n");
   content.push({text,margin:[0,3,0,10],color:muted,fontSize:9.5,lineHeight:1.25});continue;
  }
  const limit=wide?6:4;
  for(let from=1;from<Math.max(2,s.head.length);from+=limit-1){
   const keys=[0,...Array.from({length:Math.min(limit-1,s.head.length-from)},(_,i)=>from+i)];
   const name=head+(s.head.length>limit?"  ·  "+(1+(from-1)/(limit-1)):"");
   table(s,keys,name,review||from>1||(forecast&&index>0&&index<3));
  }
  if(index===0&&r.figure){
   const svg=r.figure.replaceAll("var(--accent)",teal).replaceAll("var(--cost)","#3761B5").replaceAll("var(--ink)",ink)
    .replaceAll("var(--blue)","#3761B5").replaceAll("currentColor",ink)
    .replaceAll('class="chart-label"','font-size="10" fill="'+muted+'"')
    .replaceAll('class="chart-bar"','fill="'+teal+'"').replaceAll('class="chart-gridline"','stroke="#D6E2EA"')
    .replaceAll('class="chart-line-path"','stroke="#3761B5" fill="none" stroke-width="2"')
    .replaceAll('class="chart-dot"','fill="'+teal+'"');
   content.push({svg:clean(svg),fit:[460,178],alignment:"center",margin:[0,5,0,10]});
  }
  index++;
 }
 return {info:{title:r.title,author:identity},pageSize:"A4",pageOrientation:wide?"landscape":"portrait",
  pageMargins:[41,55,41,70],defaultStyle:{font:"Roboto",fontSize:10,color:ink,lineHeight:1.12},
  header:(page)=>({columns:[
   {text:page===1?"FINCRAFTHUB":clean(identity)+"   /   "+clean(r.title),color:muted,fontSize:8.5,bold:true},
   {width:140,text:clean(r.denomination),alignment:"right",fontSize:9,color:teal,bold:true}
  ],margin:[41,24,41,0]}),
  footer:(page,pages)=>({margin:[41,10,41,0],stack:[
   {text:model?clean(r.basis)+"   ·   Preparation worksheet only. Not for filing.":"",fontSize:8.4,color:muted,margin:[0,0,0,6]},
   {columns:[{text:"FincraftHub    /    Prepared "+r.prepared,color:muted},{text:page+"   /   "+pages,alignment:"right",color:teal}],fontSize:8.4}
  ]}),content};
}
async function pdf(report){
 if(!loaded)loaded=script("vendor/pdfmake.min.js").then(()=>script("vendor/report-fonts.js")).catch(e=>{loaded=null;throw e});
 await loaded;
 const doc=window.pdfMake.createPdf(definition(report));
 return new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>reject(Error("PDF generation took too long. Try a smaller report or export Excel.")),90000);
  doc.getBlob(blob=>{clearTimeout(timer);resolve(blob)});
 });
}
window.FCH_PDF={definition,pdf};
})();
