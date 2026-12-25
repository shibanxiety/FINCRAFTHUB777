const assert=require("node:assert/strict"),{test}=require("node:test"),api=require("../fincraft-currency.js");
test("supported ISO currency formats and default, no amount conversion",()=>{
 for(const c of ["INR","USD","EUR","GBP","AED","SGD","JPY","CAD","AUD","CHF","HKD","BDT"])assert(api.valid(c));
 assert.equal(api.format(123456,"INR"),"₹1,23,456.00");assert.equal(api.format(123456,"USD"),"$123,456.00");assert.equal(api.format(123456,"EUR"),"€123,456.00");assert.equal(api.format(123456,"GBP"),"£123,456.00");
 assert.equal(api.format(123.45,"AED"),"AED 123.45");assert.equal(api.format(123.45,"JPY"),"¥123.45");assert.equal(api.format(Infinity,"USD"),"—");assert.equal(api.format(-0,"USD"),"$0.00");assert.equal(api.safe("constructor"),"INR");assert.equal(api.safe("XYZ"),"INR");
});
test("device preference, saved override, legacy INR, GST fixed and leaving tool",()=>{
 let map=new Map(),storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)},c=api.controller(storage);
 assert.equal(c.current(),"INR");assert(c.choose("USD"));assert.equal(c.preferred(),"USD");assert.equal(map.get(api.KEY),"USD");assert.equal(api.controller(storage).current(),"USD");
 assert.equal(c.enter("gst"),"INR");assert(!c.choose("GBP"));assert.equal(c.preferred(),"USD");assert.equal(c.enter("chart-maker"),"USD");assert.equal(c.enter("break-even","EUR"),"EUR");assert.equal(c.preferred(),"USD");assert.equal(c.enter(null),"USD");
 assert.equal(api.savedCode({toolId:"dcf",outputData:{currency:"CAD"}}),"CAD");assert.equal(api.savedCode({toolId:"gst",outputData:{currency:"USD"}}),"INR");assert.equal(api.savedCode({toolId:"dcf",outputData:{}}),"INR");
 assert.equal(api.savedLabel({toolId:"chart-maker",inputData:{chartUnit:"number"},outputData:{currency:"USD"}}),"Unit-neutral");assert.equal(api.savedLabel({toolId:"chart-maker",inputData:{chartUnit:"money"},outputData:{currency:"USD"}}),"USD");
});
test("trusted form units localized without replacing input or textarea contents",()=>{
 const sample={f:'<label>Amount (₹)</label><input value="₹ user label"><textarea>₹,1\n"£ and USD",2</textarea><span>Currency ₹ crore</span>',m:"Two rupees and paise."};
 const x=api.form(sample,"GBP");assert.match(x.f,/Amount \(GBP\)/);assert.match(x.f,/Currency GBP crore/);assert(x.f.includes('value="₹ user label"'));assert(x.f.includes('<textarea>₹,1\n"£ and USD",2</textarea>'));assert.match(x.m,/hundredths/);assert.equal(api.form(sample,"INR"),sample);
});
test("CSV denomination column preserves quoted multiline arbitrary text and numeric amounts",()=>{
 const raw='Name,Amount\r\n"Name ₹ USD, Inc",100.25\r\n"multi\nline ""quote""",12\r\n';
 assert.equal(api.csv(raw,"EUR"),'"Currency (monetary columns only)",Name,Amount\r\nEUR,"Name ₹ USD, Inc",100.25\r\nEUR,"multi\nline ""quote""",12\r\n');
 assert.equal(api.filename("loan.csv","USD"),"loan-USD.csv");assert.equal(api.filename("chart.svg","EUR"),"chart-EUR.svg");
});
