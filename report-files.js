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
  const data=typeof src==="string"?encoder.encode(src):src,path=encoder.encode(name);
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
 const styleCount=fmt.length+2;
 // Each band uses the same numeric formats, so amounts remain editable numbers.
 const styles=[0,1,2,3,4].flatMap(band=>[0,0,...fmt.map((_,i)=>164+i)].map((n,j)=>{
  const font=band===4?3:band?2:j===1?1:0;
  const fill=band===2?3:band===3?4:j===1?2:0;
  return '<xf xfId="0" numFmtId="'+n+'" fontId="'+font+'" fillId="'+fill+'" borderId="'+(band===1?1:0)+'" applyNumberFormat="1" applyAlignment="1" applyFill="1" applyFont="1" applyBorder="1"><alignment vertical="center" horizontal="'+(n?"right":"left")+'" indent="1" wrapText="1"/></xf>';
 }));
 const fonts=[["193047",11],["FFFFFF",11],["065D55",11],["172D42",16]].map(([color,size],i)=>'<font>'+(i?'<b/>':'')+'<color rgb="FF'+color+'"/><sz val="'+size+'"/><name val="Calibri"/></font>').join("");
 const fills=["124E50","DFF3EC","EDF3F6"].map(c=>'<fill><patternFill patternType="solid"><fgColor rgb="FF'+c+'"/><bgColor indexed="64"/></patternFill></fill>').join("");
 files["xl/styles.xml"]='<styleSheet xmlns="'+main+'"><numFmts count="'+fmt.length+'">'+fmt.map((x,i)=>'<numFmt numFmtId="'+(164+i)+'" formatCode="'+x+'"/>').join("")+'</numFmts><fonts count="4">'+fonts+'</fonts><fills count="5"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>'+fills+'</fills><borders count="2"><border/><border><top style="thin"><color rgb="FFAFCCCA"/></top></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="'+styles.length+'">'+styles.join("")+'</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
 if(r.logo){
  files["[Content_Types].xml"]=files["[Content_Types].xml"].replace('</Types>','<Default Extension="png" ContentType="image/png"/><Override PartName="/xl/drawings/drawing1.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/></Types>');
  files["xl/media/company.png"]=Uint8Array.from(atob(r.logo.split(",")[1]),c=>c.charCodeAt(0));
  files["xl/worksheets/_rels/sheet1.xml.rels"]=links([["drawing","../drawings/drawing1.xml"]]);
  files["xl/drawings/_rels/drawing1.xml.rels"]=links([["image","../media/company.png"]]);
  files["xl/drawings/drawing1.xml"]='<xdr:wsDr xmlns:xdr="'+ns+'drawingml/2006/spreadsheetDrawing" xmlns:a="'+ns+'drawingml/2006/main" xmlns:r="'+rel+'"><xdr:oneCellAnchor><xdr:from><xdr:col>0</xdr:col><xdr:colOff>95250</xdr:colOff><xdr:row>0</xdr:row><xdr:rowOff>47625</xdr:rowOff></xdr:from><xdr:ext cx="952500" cy="476250"/><xdr:pic><xdr:nvPicPr><xdr:cNvPr id="1" name="Company logo"/><xdr:cNvPicPr/></xdr:nvPicPr><xdr:blipFill><a:blip r:embed="rId1"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill><xdr:spPr><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:oneCellAnchor></xdr:wsDr>';
 }
 const repeat=[];
 sheets.forEach((s,i)=>{
  const n=Math.max(2,s.head.length),hasLogo=i===0&&!!r.logo;
  const sectionTitle=r.title===s.title?"Cost breakdown":s.title;
  const rows=[...(hasLogo?[[""]]:[]),[r.company||"FincraftHub"],[r.title],[r.info],[sectionTitle],s.head,...s.rows];
  const header=hasLogo?5:4;
  const widths=Array.from({length:n},(_,k)=>k===0?40:Math.min(65,Math.max(n===2?32:21,...s.rows.map(a=>String(a[k]?.text??a[k]??"").length+5))));
  const merges=[];
  const xml=rows.map((row,j)=>{
   const wide=row.length===1;
   if(wide)merges.push(j+1);
   const lines=Math.max(1,...row.map((v,k)=>String(v?.text??v??"").split("\n").reduce((a,t)=>a+Math.max(1,Math.ceil(t.length/((wide?widths[0]+widths[1]:widths[k])*.72))),0)));
   const band=j===header-3?4:j===header-1?3:j>header?rank(row[0],s):0;
   const height=hasLogo&&j===0?46:Math.min(405,lines*(band===4?24:16)+10);
   return '<row r="'+(j+1)+'" ht="'+height+'" customHeight="1">'+row.map((v,k)=>{
    const ref=col(k)+(j+1),offset=band*styleCount;
    if(Number.isFinite(v?.num))return '<c r="'+ref+'" s="'+(styleFor(v)+offset)+'"><v>'+v.num+'</v></c>';
    const str=String(v?.text??v??"");
    if(str.length>32767)throw Error("A field exceeds Excel’s cell size limit. Shorten the field or use PDF.");
    return '<c r="'+ref+'" s="'+(offset+(j===header?1:0))+'" t="inlineStr"><is><t xml:space="preserve">'+esc(str.replace(/_x([0-9a-f]{4})_/gi,"_x005F_x$1_"))+'</t></is></c>';
   }).join("")+'</row>';
  }).join("");
  const sheetName=(i+1)+" "+s.title.replace(/[\\/:*?\[\]]/g," ").slice(0,28);
  repeat.push('<definedName name="_xlnm.Print_Titles" localSheetId="'+i+'">'+"'"+esc(sheetName.replaceAll("'","''"))+"'!$"+(header+1)+":$"+(header+1)+'</definedName>');
  files["xl/worksheets/sheet"+(i+1)+".xml"]='<worksheet xmlns="'+main+'" xmlns:r="'+rel+'"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView showGridLines="0" workbookViewId="0"><pane ySplit="'+(header+1)+'" topLeftCell="A'+(header+2)+'" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>'+widths.map((w,k)=>'<col min="'+(k+1)+'" max="'+(k+1)+'" width="'+w+'" customWidth="1"/>').join("")+'</cols><sheetData>'+xml+'</sheetData><mergeCells count="'+merges.length+'">'+merges.map(j=>'<mergeCell ref="A'+j+':'+col(n-1)+j+'"/>').join("")+'</mergeCells><pageMargins left="0.45" right="0.45" top="0.55" bottom="0.65" header="0.25" footer="0.3"/><pageSetup paperSize="9" orientation="'+(n>3?"landscape":"portrait")+'" fitToWidth="1" fitToHeight="0"/><headerFooter><oddFooter>&amp;LFincraftHub&amp;R&amp;P / &amp;N</oddFooter></headerFooter>'+(hasLogo?'<drawing r:id="rId1"/>':'')+'</worksheet>';
 });
 files["xl/workbook.xml"]=files["xl/workbook.xml"].replace("</workbook>","<definedNames>"+repeat.join("")+"</definedNames></workbook>");
 return zip(files);
}
function rank(key,s){
 if(s.title==="Filing review"||s.title==="Working notes")return 0;
 if(/^(Full cost of sales|Operating profit$|Total assets|Total (liabilities and equity|equity and liabilities)|Profit for the period|Net income|Closing cash|Result$|Grand total$)/i.test(key))return 2;
 return /^(Prime cost|Direct cost subtotal|Works cost|Factory cost|Cost of production|Cost of goods sold|Gross profit|Profit before tax|Total\b|Net change|Operating activities|Investing activities|Financing activities|Balance difference)/i.test(key)?1:0;
}
function prepare(r){
 const long=d=>new Date(d+"T00:00:00Z").toLocaleDateString("en-GB",{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"});
 r.prepared=long(r.date);
 const projected=r.id==="three-statement"&&!r.advanced;
 if(r.id==="cost-sheet")r.title="Statement of cost";
 if(r.id==="three-statement")r.title=projected?"Five-year financial forecast":"Financial statements";
 r.period=r.end?(projected?"Base year ended ":r.opt?"For the year ended ":"Period ending ")+long(r.end):"Prepared "+r.prepared;
 r.denomination=r.unit===r.code?"Amounts in "+r.code:r.unit||"";
 r.basis=r.opt?[r.opt.place,r.opt.entity,r.opt.standard,r.opt.detail].filter(Boolean).join(" · "):"";
 r.info=[r.period,r.denomination,r.basis,r.opt?"Preparation worksheet only. Not for filing.":"",r.warning].filter(Boolean).join("   ·   ");
 return r;
}
async function logo(file){
 if(!["image/png","image/jpeg"].includes(file.type)||file.size>4*1024*1024)throw Error("Choose a PNG or JPEG logo up to 4 MB.");
 const image=await createImageBitmap(file);
 try{
  const canvas=document.createElement("canvas");canvas.width=480;canvas.height=240;
  const scale=Math.min(480/image.width,240/image.height),w=image.width*scale,h=image.height*scale;
  canvas.getContext("2d").drawImage(image,(480-w)/2,(240-h)/2,w,h);
  return canvas.toDataURL("image/png");
 }finally{image.close()}
}
async function output(report,type,current=()=>true){
 const r=prepare(report);
 const blob=type==="xlsx"?xlsx(r):await window.FCH_PDF.pdf(r);
 if(!current())return;
 const a=document.createElement("a");a.href=URL.createObjectURL(blob);
 a.download=[r.company||"FincraftHub",r.id,r.end||r.date].join("-").replace(/[\\/:*?"<>|\x00-\x1f]/g,"_")+"."+type;
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
}
window.FCH_FILES={output,xlsx,rank,prepare,logo};
})();
