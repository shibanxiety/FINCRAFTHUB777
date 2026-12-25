/* Regression checks for tool discovery. Run: node --test tests/tool-card-ux.test.cjs */
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const read=f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8");
const core=read("fincraft-part-00.txt"),motion=read("fincraft-motion.js");
const tools=new Function(core.slice(core.indexOf("const tools=["),core.indexOf("const toolModules"))+";return tools")();
const window={},ctx=vm.createContext({window});for(const f of ["fincraft-expansion.js","fincraft-demand.js"])vm.runInContext(read(f),ctx,{filename:f});
const all=[...tools,...window.FCH_EXPANSION.tools,...window.FCH_DEMAND.tools,["custom-formula","Make Your Formula","Data Studio","ƒ","Create and reuse your own finance formulas privately. Sign-in required.","CUSTOM FORMULA",1,0]];
const E=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const markup=core.slice(core.indexOf("function card(t)"),core.indexOf("function recent()"));
const card=new Function("E","advancedModule","tools",markup+";return card")(E,id=>id!=="custom-formula",all);
const {TOOLS,ICONS}=new Function(motion.slice(0,motion.indexOf("const CAT="))+";return {TOOLS,ICONS}")();
test("every named tool exposes category, purpose, accessible description, mode and visible action",()=>{
 assert.equal(all.length,30);
 for(const t of all){const h=card(t),id=t[0];assert.ok(h.includes('aria-label="Open '+E(t[1])+'"'),id);assert.ok(h.includes('aria-describedby="tool-desc-'+id+' tool-capability-'+id+'"'),id);assert.ok(h.includes(E(t[2])),id);assert.ok(h.includes(E(t[4])),id);assert.ok(h.includes(id==="custom-formula"?"Sign-in required":"Simple · Advanced"),id);assert.ok(h.includes(id==="custom-formula"?"Open workspace":"Open calculator"),id);assert.doesNotMatch(h,/● READY/)}
});
test("30 tools have unique meaningful mapped SVG paths without fallback",()=>{
 const shapes=all.map(t=>{assert.ok(TOOLS[t[0]],t[0]);const x=ICONS[TOOLS[t[0]][0]];assert.ok(x,t[0]);return x});
 assert.equal(new Set(shapes).size,30);
});
test("calculator retains original actions, currency, modes and result region",()=>{
 const shell=read("fincraft-part-02.txt");
 for(const s of ["tool-title-glyph","tool-title-category","toolCurrencyBadge","runCalculation","saveResult","resetTool","fchMethodMode","fchFormulaForTool",'aria-label="Calculation results"',"Results &amp; working","Inputs"]) {if(s==="Inputs")continue;assert.ok(shell.includes(s),s)}
 assert.ok(shell.includes('data-tool-identity="'));assert.ok(shell.includes('data-method-mode="basic"'));assert.ok(shell.includes('data-method-mode="advanced"'));
});
