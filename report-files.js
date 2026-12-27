// Browser-only report writers. Never use formula cells or load external resources.
(function(){
"use strict";
const encoder=new TextEncoder();
const esc=v=>String(v??"").replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
const word=n=>[n&255,n>>>8&255],long=n=>[...word(n),...word(n>>>16)];
const crcTable=Array.from({length:256},(_,i)=>{
 for(let b=0;b<8;b++)i=i&1?(i>>>1)^0xedb88320:i>>>1;
 return i;
});
// ZIP STORE avoids dependencies and works offline, including in older browsers.
function zip(files){
 const body=[],central=[];let offset=0,size=0;
 for(const [name,src] of Object.entries(files)){
  const data=encoder.encode(src),path=encoder.encode(name);
  let c=-1;for(const b of data)c=(c>>>8)^crcTable[(c^b)&255];
  const h=[20,0,0,0,0,0,0,0,33,0,...long(~c),...long(data.length),...long(data.length),...word(path.length),0,0];
  const local=Uint8Array.from([80,75,3,4,...h,...path]);
  const entry=Uint8Array.from([80,75,1,2,20,0,...h,...Array(10).fill(0),...long(offset),...path]);
  body.push(local,data);central.push(entry);size+=entry.length;offset+=local.length+data.length;
 }
 const n=word(central.length);
 return new Blob([...body,...central,Uint8Array.from([80,75,5,6,0,0,0,0,...n,...n,...long(size),...long(offset),0,0])],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});
}
const col=n=>n<26?String.fromCharCode(65+n):col(Math.floor(n/26)-1)+col(n%26);
function xlsx(r){
 const ns="http://schemas.openxmlformats.org/",main=ns+"spreadsheetml/2006/main",rel=ns+"officeDocument/2006/relationships";
 const files={},sheets=r.sections;
 const types="application/vnd.openxmlformats-officedocument.spreadsheetml.";
 files["[Content_Types].xml"]='<Types xmlns="'+ns+'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'+["workbook","styles",...sheets.map((_,i)=>"worksheets/sheet"+(i+1))].map((f,i)=>'<Override PartName="/xl/'+f+'.xml" ContentType="'+types+(i===0?"sheet.main":i===1?"styles":"worksheet")+'+xml"/>').join("")+'</Types>';
 function links(list){return '<Relationships xmlns="'+ns+'package/2006/relationships">'+list.map(([type,file],i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+rel+'/'+type+'" Target="'+file+'"/>').join("")+'</Relationships>'}
 files["_rels/.rels"]=links([["officeDocument","xl/workbook.xml"]]);
 files["xl/_rels/workbook.xml.rels"]=links([...sheets.map((_,i)=>["worksheet","worksheets/sheet"+(i+1)+".xml"]),["styles","styles.xml"]]);
 files["xl/workbook.xml"]='<workbook xmlns="'+main+'" xmlns:r="'+rel+'"><sheets>'+sheets.map((s,i)=>'<sheet name="'+esc((i+1)+" "+s.title.replace(/[\\/:*?\[\]]/g," ").slice(0,28))+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join("")+'</sheets></workbook>';
 const group="#,##0";
 const fmt=[group+".00","0.00%",group,group+".00##########"];
 // Use literal separators for South Asian and Swiss displays because
 // Excel otherwise replaces the grouping with the machine's regional setting.
 function styleFor(v){
  const base=v.style||2;
  if(base===3||!["INR","BDT","CHF"].includes(r.code))return base;
  const digits=Math.abs(v.num).toFixed(base===2?2:12).split(".")[0].length;
  if(digits<=3||digits>15)return base;
  let mask="##0",left=digits-3;
  const step=r.code==="CHF"?3:2;
  while(left>0){
   mask="#".repeat(Math.min(step,left))+(step===3?"\\’":"\\,")+mask;
   left-=step;
  }
  mask+=base===4?"":base===2?".00":".00##########";
  if(!fmt.includes(mask))fmt.push(mask);
  return fmt.indexOf(mask)+2;
 }
 for(const s of sheets)for(const row of s.rows)for(const v of row)if(Number.isFinite(v?.num))styleFor(v);
 files["xl/styles.xml"]='<styleSheet xmlns="'+main+'"><numFmts count="'+fmt.length+'" >'+fmt.map((x,i)=>'<numFmt numFmtId="'+(164+i)+'" formatCode="'+x+'"/>').join("")+'</numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><color rgb="FFFFFFFF"/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF105354"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="'+(fmt.length+2)+'" >'+[0,0,...fmt.map((_,i)=>164+i)].map((n,i)=>'<xf xfId="0" numFmtId="'+n+'" fontId="'+(i===1?1:0)+'" fillId="'+(i===1?2:0)+'" borderId="0" applyNumberFormat="1" applyAlignment="1" applyFill="1" applyFont="1"><alignment vertical="center" wrapText="1"/></xf>').join("")+'</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
 sheets.forEach((s,i)=>{
  const rows=[[r.title],[r.info],[s.title],s.head,...s.rows],n=Math.max(2,s.head.length);
  const widths=Array.from({length:n},(_,k)=>k===0?38:Math.min(62,Math.max(23,...rows.slice(3).map(a=>String(a[k]?.text??a[k]??"").length+4))));
  const merges=[1,2,3];
  const xml=rows.map((row,j)=>{
   const wide=row.length===1;
   if(wide&&j>=3&&n>1)merges.push(j+1);
   const lines=Math.max(1,...row.map((v,k)=>String(v?.text??v??"").split("\n").reduce((a,t)=>a+Math.max(1,Math.ceil(t.length/((wide?widths[0]+widths[1]:widths[k])*.78))),0)));
   return '<row r="'+(j+1)+'" ht="'+Math.min(405,lines*17+10)+'" customHeight="1">'+row.map((v,k)=>{
    const ref=col(k)+(j+1);
    if(Number.isFinite(v?.num))return '<c r="'+ref+'" s="'+styleFor(v)+'"><v>'+v.num+'</v></c>';
    const str=String(v?.text??v??"");
    if(str.length>32767)throw Error("A field exceeds Excel’s cell size limit. Shorten the field or use PDF.");
    return '<c r="'+ref+'" s="'+(j===0||j===3?1:0)+'" t="inlineStr"><is><t xml:space="preserve">'+esc(str.replace(/_x([0-9a-f]{4})_/gi,"_x005F_x$1_"))+'</t></is></c>'
   }).join("")+'</row>'
  }).join("");
  files["xl/worksheets/sheet"+(i+1)+".xml"]='<worksheet xmlns="'+main+'"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView workbookViewId="0"><pane ySplit="4" topLeftCell="A5" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>'+widths.map((w,k)=>'<col min="'+(k+1)+'" max="'+(k+1)+'" width="'+w+'" customWidth="1"/>').join("")+'</cols><sheetData>'+xml+'</sheetData><mergeCells count="'+merges.length+'">'+merges.map(j=>'<mergeCell ref="A'+j+':'+col(n-1)+j+'"/>').join("")+'</mergeCells><pageSetup orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>';
 });
 return zip(files);
}
function printView(r){
 let out='<header>FINCRAFTHUB &nbsp; / &nbsp; '+esc(r.date)+'</header><h1>'+esc(r.title)+'</h1><p>'+esc(r.info)+'</p>';
 if(r.figure)out+=r.figure;
 for(const s of r.sections){
  const n=s.head.length;
  // Repeat the row label on wide schedules instead of clipping columns.
  for(let start=1;start<Math.max(n,2);start+=5){
   const columns=row=>[row[0],...row.slice(start,start+5)];
   out+='<h2>'+esc(s.title)+(n>6?" · "+Math.ceil(start/5):"")+'</h2><table><thead><tr>'+columns(s.head).map(v=>'<th>'+esc(v)+'</th>').join("")+'</tr></thead><tbody>';
   for(const row of s.rows)out+='<tr>'+columns(row).map(v=>'<td'+(row.length===1?' colspan="'+Math.min(6,n)+'"':"")+(Number.isFinite(v?.num)?' class="amount"':"")+'>'+esc(v?.text??v)+'</td>').join("")+'</tr>';
   out+='</tbody></table>';
  }
 }
 return '<!doctype html><html lang="en"><meta charset="utf-8"><title>'+esc(r.title)+'</title><style>@page{size:A4 landscape;margin:14mm}body{font:11pt/1.45 Arial,sans-serif;color:#10233d;margin:0}svg{display:block;width:78%;max-height:63mm;margin:auto;--accent:#007c70;--cost:#315cb8;--blue:#315cb8}.chart-gridline{stroke:#bccbd2}.chart-label{font-size:10px;fill:#22334a}.chart-bar{fill:#007c70}.chart-line-path{fill:none;stroke:#315cb8;stroke-width:3}.chart-dot{fill:#007c70}header,h2{color:#006458}h1{margin:8px 0}h2{font-size:14pt;margin:20px 0 5px;break-after:avoid}table{width:100%;border-collapse:collapse;font-size:10pt}thead{display:table-header-group}tr{break-inside:avoid}td,th{padding:6px;text-align:left;border-bottom:1px solid #d9e2e6;overflow-wrap:anywhere;max-width:72mm;white-space:pre-wrap}th{color:#005e53;border-bottom:2px solid #006458}.amount{text-align:right;font-variant-numeric:tabular-nums}</style><body>'+out+'</body></html>';
}
function output(r,type){
 if(type==="xlsx"){
  const a=document.createElement("a");a.href=URL.createObjectURL(xlsx(r));a.download="FincraftHub-"+r.id+"-"+r.date+".xlsx";
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);return
 }
 const frame=document.createElement("iframe");
 frame.title="Printable report";frame.setAttribute("aria-hidden","true");frame.style.cssText="position:fixed;left:-12000px;top:0;width:1100px;height:800px;border:0";
 frame.onload=()=>{
  const w=frame.contentWindow;
  w.onafterprint=()=>setTimeout(()=>frame.remove(),300);
  w.focus();w.print();
 };
 frame.srcdoc=printView(r);document.body.append(frame);
}
window.FCH_FILES={output,xlsx,printView};
})();
