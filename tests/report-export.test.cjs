const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const window={};
for(const file of ['report-models.js','report-files.js']){
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'..',file),'utf8'),{window,TextEncoder,Blob,Intl});
}
const {build}=window.FCH_MODELS;
const opts={place:'India',country:'IN',standard:'Indian AS',entity:'Private company',end:'2026-03-31'};
const n=x=>({num:x,text:String(x)});
const model={revenue:200,cogs:70,opex:40,dep:5,ebit:85,interest:10,tax:20,ni:55,cash:100,ncash:125,cfo:50,delta:10,capex:20,draw:10,principal:10,dividend:5,nequity:160,nap:20,ndebt:30,nar:30,ninv:25,nppe:30,check:0};
test('Balance sheet ordering follows selected framework. Cash flow and performance agree.',()=>{
 for(const [country,standard,first] of [['IN','Indian AS','Shareholders’ funds'],['IN','Ind AS','Property, plant and equipment'],['US','US GAAP','Cash'],['GB','FRS 102','Tangible fixed assets']]){
  const [bs,pl,cf,notes]=build('three-statement',{...opts,country,standard},[model],n);
  assert.equal(bs.rows[0][0],first);assert.equal(pl.rows.at(-1)[1].num,55);
  const val=label=>cf.rows.find(x=>x[0]===label)[1].num;
  assert.equal(val('Closing cash'),val('Opening cash')+val('Operating activities')+val('Investing activities · capital spend')+val('Financing activities'));
  assert.match(notes.rows[1][1],/Not a statutory form/);
 }
});
test('Cost statement preserves model amounts and separates selling expense',()=>{
 const input={mat:250,lab:10,exp:40,prime:300,fo:50,works:350,ad:30,production:380,se:10,salesCost:390};
 const sheet=build('cost-sheet',opts,input,n)[0];
 assert.equal(sheet.rows.at(-1)[1].num,390);
 assert.equal(sheet.rows.find(x=>x[0]==='Cost of production')[1].num,380)
});
test('Workbook stores amounts as numbers, hostile labels as text and escapes markup',async()=>{
 const report={title:'=SUM(A1:A2)',date:'2026-03-31',code:'INR',info:'INR',sections:[{title:'Totals',head:['Item','Amount'],rows:[['<img src=x>',n(-42)]]}]};
 const bytes=new Uint8Array(await window.FCH_FILES.xlsx(report).arrayBuffer());
 const raw=new TextDecoder().decode(bytes);
 assert.equal(raw.slice(0,2),'PK');assert.match(raw,/<v>-42<\/v>/);assert.doesNotMatch(raw,/<f>/);
 assert.match(raw,/inlineStr/);assert.match(raw,/&lt;img src=x&gt;/);
 assert.doesNotMatch(raw,/<img/);
});
test('Bangladeshi taka and INR use lakh grouping. USD uses three-digit groups.',()=>{
 const c=require('../fincraft-currency.js');
 assert.equal(c.format(12345678,'BDT'),'৳1,23,45,678.00');
 assert.equal(c.format(12345678,'INR'),'₹1,23,45,678.00');
 assert.equal(c.format(12345678,'USD'),'$12,345,678.00');
});
test("Cost report uses the year-end independently from preparation date",()=>{
 const r=window.FCH_FILES.prepare({id:"cost-sheet",date:"2026-12-27",end:"2026-12-01",opt:opts,code:"USD",unit:"USD"});
 assert.equal(r.title,"Statement of cost");assert.equal(r.period,"For the year ended 1 December 2026");
 assert.equal(r.prepared,"27 December 2026");assert.match(r.info,/Amounts in USD/);assert.match(r.info,/Not for filing/);
 assert.equal(window.FCH_FILES.rank("Prime cost",{}),1);assert.equal(window.FCH_FILES.rank("Full cost of sales",{}),2);
});
test("Five-year forecast is identified separately from historical accounts",()=>{
 const r=window.FCH_FILES.prepare({id:"three-statement",date:"2026-12-27",end:"2026-03-31",opt:opts,advanced:false,unit:"INR",code:"INR"});
 assert.match(r.title,/forecast/);assert.equal(r.period,"Base year ended 31 March 2026");
});
