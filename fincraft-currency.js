/* Currency denomination, not exchange-rate conversion. */
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.FCH_CURRENCY=api;})(typeof window!=="undefined"?window:globalThis,function(){
"use strict";
const choices={
 INR:["Indian rupee","en-IN","₹"],USD:["US dollar","en-US","$"],EUR:["Euro","en-IE","€"],GBP:["British pound","en-GB","£"],AED:["UAE dirham","en-AE","AED "],SGD:["Singapore dollar","en-SG","S$"],JPY:["Japanese yen","en-JP","¥"],AUD:["Australian dollar","en-AU","A$"],CAD:["Canadian dollar","en-CA","C$"],CHF:["Swiss franc","en-CH","CHF "],HKD:["Hong Kong dollar","en-HK","HK$"],BDT:["Bangladeshi taka","bn-BD-u-nu-latn","৳"]
};
const KEY="fch-currency-denomination-v1";
const valid=code=>typeof code==="string"&&Object.prototype.hasOwnProperty.call(choices,code);
const safe=code=>valid(code)?code:"INR";
const fixed=id=>id==="gst";
const effective=(id,code)=>fixed(id)?"INR":safe(code);
const symbol=code=>choices[safe(code)][2].trim();
function format(n,code,d=2){if(!Number.isFinite(n))return "—";const c=safe(code),fmt=new Intl.NumberFormat(choices[c][1],{minimumFractionDigits:d,maximumFractionDigits:d});return choices[c][2]+fmt.format(Object.is(n,-0)?0:n)}
function savedCode(row){return effective(row?.toolId,row?.outputData?.currency)}
function savedLabel(row){return row?.toolId==="chart-maker"&&row?.inputData?.chartUnit!=="money"&&row?.inputData?.xchartunit!=="money"?"Unit-neutral":savedCode(row)}
function read(storage){try{return safe(storage?.getItem(KEY))}catch{return "INR"}}
function write(storage,code){if(!valid(code))return false;try{storage?.setItem(KEY,code);return true}catch{return false}}
/* Only trusted calculator config markup is processed; never saved inputs, textarea bodies or user text. */
function form(config,code){
 if(!config||typeof config.f!=="string")return config;
 const c=safe(code);if(c==="INR")return config;
 const replace=s=>s.replace(/₹/g,c).replace(/\b(?:rupees and paise|paise)\b/gi,"hundredths of a currency unit");
 // All default user data (including illustrative CSV) stays unchanged. Transform text nodes in authored labels/hints only.
 const html=config.f.replace(/<textarea\b[^>]*>[\s\S]*?<\/textarea>|<input\b[^>]*>|<[^>]*>|[^<]+/gi,part=>part.startsWith("<")?part:replace(part));
 return {...config,f:html,m:typeof config.m==="string"?replace(config.m):config.m};
}
function csv(data,code){
 if(typeof data!=="string"||!data)return data;const c=safe(code);let result='"Currency (monetary columns only)",',inQuotes=false,row=0;
 for(let i=0;i<data.length;i++){const ch=data[i];if(ch==='"'){if(inQuotes&&data[i+1]==='"'){result+='""';i++;continue}inQuotes=!inQuotes;}if(!inQuotes&&(ch==="\n"||ch==="\r")){if(ch==="\r"&&data[i+1]==="\n"){result+="\r\n";i++}else result+=ch;if(i<data.length-1)result+=c+",";row++;}else result+=ch}
 // Add the currency code to each data row only; numeric values and arbitrary labels remain unchanged.
 return result;
}
function filename(name,code){return name.replace(/(\.[^.]+)$/,"-"+safe(code)+"$1")}
function controller(storage){let preferred=read(storage),current=preferred,id=null;return {preferred:()=>preferred,current:()=>current,tool:()=>id,enter(tool,override){id=tool??null;current=effective(id,override===undefined?preferred:override);return current},choose(code){if(!valid(code)||fixed(id))return false;preferred=code;current=code;write(storage,code);return true}}}
return {choices,KEY,valid,safe,fixed,effective,symbol,format,savedCode,savedLabel,read,write,form,csv,filename,controller};
});
