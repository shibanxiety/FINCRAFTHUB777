/* Custom Formula — isolated account-only UI. The pure arithmetic engine is public client code;
   Supabase verifies identity and RLS protects saved formula records. No user text is executed. */
(function(root,factory){
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  else root.FCH_FORMULA=api.createWorkspace(root);
})(typeof window==="object"?window:globalThis,function(){
  "use strict";
  const ID="custom-formula", LIMIT=1e100, own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
  const tools=[[ID,"Make Your Formula","Data Studio","ƒ","Create and reuse your own finance formulas privately. Sign-in required.","CUSTOM FORMULA · ACCOUNT ONLY",1,0]];
  const functionSpecs=new Map([
    ["abs",{min:1,max:1,apply:a=>Math.abs(a[0])}],
    ["sqrt",{min:1,max:1,apply:a=>Math.sqrt(a[0])}],
    ["pow",{min:2,max:2,apply:a=>Math.pow(a[0],a[1])}],
    ["min",{min:2,max:8,apply:a=>Math.min(...a)}],
    ["max",{min:2,max:8,apply:a=>Math.max(...a)}],
    ["round",{min:1,max:2,apply:a=>{const d=a[1]??0;if(!Number.isInteger(d)||d<0||d>8)throw Error("ROUND decimals must be an integer from 0 to 8.");const k=10**d;return Math.round(a[0]*k)/k}}],
    ["ln",{min:1,max:1,apply:a=>Math.log(a[0])}],
    ["log10",{min:1,max:1,apply:a=>Math.log10(a[0])}]
  ]);
  const badNames=new Set(["__proto__","prototype","constructor"]);
  function bounded(n){if(!Number.isFinite(n)||Math.abs(n)>LIMIT)throw Error("A number or result is outside the supported range.");return n}
  function parse(text){
    if(typeof text!=="string"||!text.trim())throw Error("Enter a formula.");
    if(text.length>512)throw Error("Use at most 512 characters.");
    const tokens=[];let i=0;
    while(i<text.length){
      const tail=text.slice(i);
      if(/^\s/.test(tail)){i++;continue}
      let m=tail.match(/^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/);
      if(m){tokens.push({k:"number",v:bounded(Number(m[0]))});i+=m[0].length}
      else if((m=tail.match(/^[A-Za-z_][A-Za-z0-9_]*/))){
        if(m[0].length>32||badNames.has(m[0].toLowerCase()))throw Error("Variable names must be 1–32 letters, numbers or underscores and must not be reserved.");
        tokens.push({k:"name",v:m[0]});i+=m[0].length;
      }else if("+-*/^(),".includes(tail[0])){tokens.push({k:tail[0]});i++}
      else throw Error("Unsupported symbol at character "+(i+1)+". Use arithmetic, names, parentheses and commas.");
      if(tokens.length>160)throw Error("Formula is too complex (maximum 160 tokens).");
    }
    tokens.push({k:"end"});let p=0;const names=new Set(),peek=()=>tokens[p],take=k=>peek().k===k?tokens[p++]:null;
    const expect=k=>{if(!take(k))throw Error("Expected "+k+".")};
    const depth=d=>{if(d>40)throw Error("Formula nesting is too deep.")};
    function primary(d){
      depth(d);const num=take("number");if(num)return {k:"number",v:num.v};
      const name=take("name");
      if(name){
        if(take("(")){
          const key=name.v.toLowerCase(),spec=functionSpecs.get(key);
          if(!spec)throw Error("Unknown function: "+name.v+".");
          const args=[];if(!take(")")){do{args.push(sum(d+1))}while(take(","));expect(")")}
          if(args.length<spec.min||args.length>spec.max)throw Error(name.v.toUpperCase()+" expects "+(spec.min===spec.max?spec.min:spec.min+"–"+spec.max)+" argument(s).");
          return {k:"call",name:key,args};
        }
        names.add(name.v);if(names.size>20)throw Error("Use at most 20 variables.");return {k:"variable",v:name.v};
      }
      if(take("(")){const v=sum(d+1);expect(")");return v}
      throw Error("Expected a number, variable or opening parenthesis.");
    }
    function power(d){depth(d);const l=primary(d);return take("^")?{k:"binary",op:"^",l,r:unary(d+1)}:l}
    function unary(d){depth(d);if(take("+"))return unary(d+1);if(take("-"))return {k:"negative",a:unary(d+1)};return power(d)}
    function product(d){let n=unary(d);while(peek().k==="*"||peek().k==="/"){const op=tokens[p++].k;n={k:"binary",op,l:n,r:unary(d)}}return n}
    function sum(d){let n=product(d);while(peek().k==="+"||peek().k==="-"){const op=tokens[p++].k;n={k:"binary",op,l:n,r:product(d)}}return n}
    const ast=sum(0);if(peek().k!=="end")throw Error("Unexpected token. Use * for multiplication and balanced parentheses.");
    return {ast,variables:[...names]};
  }
  function evaluate(parsed,values){
    let steps=0;
    function walk(n){
      if(++steps>200)throw Error("Formula exceeds the calculation limit.");
      if(n.k==="number")return n.v;
      if(n.k==="variable"){
        if(!values||!own(values,n.v)||typeof values[n.v]!=="number")throw Error("Enter a value for "+n.v+".");
        return bounded(values[n.v]);
      }
      if(n.k==="negative")return bounded(-walk(n.a));
      if(n.k==="call")return bounded(functionSpecs.get(n.name).apply(n.args.map(walk)));
      if(n.k==="binary"){
        const l=walk(n.l),r=walk(n.r);let z;
        switch(n.op){case "+":z=l+r;break;case "-":z=l-r;break;case "*":z=l*r;break;case "/":if(r===0)throw Error("Cannot divide by zero.");z=l/r;break;case "^":z=Math.pow(l,r);break;default:throw Error("Unsupported operator.")}
        return bounded(z);
      }
      throw Error("Invalid formula.");
    }
    return walk(parsed.ast);
  }
  function createGate(getClient){
    let revision=0,owner=null;
    const reset=()=>{revision++;owner=null};
    const current=t=>!!t&&t.revision===revision&&t.uid===owner;
    async function verify(){
      const rev=revision,client=getClient();if(!client?.auth?.getUser)return null;
      try{
        const {data,error}=await client.auth.getUser();
        if(rev!==revision)return null;
        const u=data?.user;
        if(error||!u?.id||u.is_anonymous){reset();return null}
        if(owner&&owner!==u.id){reset();return null}
        owner=u.id;return {uid:owner,revision:rev,client};
      }catch(e){if(rev===revision)reset();return null}
    }
    return {reset,current,verify};
  }
  const defaults={name:"",expression:"",unit:"",values:Object.create(null)};
  const examples=[
    ["Gross margin %","(revenue - cost) / revenue * 100","%"],
    ["Future value","principal * (1 + rate / 100)^years","₹"],
    ["Break-even units","fixed_cost / (price - variable_cost)","units"]
  ];
  // Optional, standalone starting points. These are illustrative one-line formulas,
  // not copies of the source calculator or its private/current input values.
  const starters=new Map([
    ["break-even",["Break-even units","fixed_cost / (price - variable_cost)","units"]],
    ["dcf",["Single cash flow present value","cash_flow / (1 + discount_rate / 100)^period","₹"]],
    ["budget-actual",["Actual less budget","actual - budget","₹"]],
    ["ratios",["Current ratio","current_assets / current_liabilities","x"]],
    ["cost-sheet",["Prime cost","direct_material + direct_labour + direct_expenses","₹"]],
    ["npv-irr",["Single-period project NPV","cash_flow / (1 + discount_rate / 100) - initial_outlay","₹"]],
    ["depreciation",["Annual straight-line depreciation","(cost - salvage_value) / useful_life","₹"]],
    ["emi",["Periodic loan interest amount","outstanding_balance * periodic_rate / 100","₹"]],
    ["material-variance",["Material price variance (actual minus standard)","actual_quantity * (actual_price - standard_price)","₹"]],
    ["forecast",["One-period revenue forecast","revenue * (1 + growth_rate / 100)","₹"]],
    ["wacc",["CAPM cost of equity %","risk_free_rate + beta * market_risk_premium","%"]],
    ["three-statement",["Simplified operating profit","revenue - cost_of_sales - operating_expenses","₹"]],
    ["working-capital",["Cash conversion cycle","inventory_days + receivable_days - payable_days","days"]],
    ["scenario",["Revenue change %","(scenario_revenue - base_revenue) / base_revenue * 100","%"]],
    ["comps",["EV / EBITDA","enterprise_value / ebitda","x"]],
    ["gst",["GST amount","taxable_value * gst_rate / 100","₹"]],
    ["inventory",["Average unit cost","total_cost / total_units","₹"]],
    ["labour-variance",["Labour rate variance (actual minus standard)","actual_hours * (actual_rate - standard_rate)","₹"]],
    ["mis",["Actual versus target %","actual / target * 100","%"]],
    ["bank-reconciliation",["Bank balance before error adjustments","closing_balance + deposits_in_transit - outstanding_payments","₹"]],
    ["dupont-roe",["Three-factor ROE %","profit_margin_percent * asset_turnover * equity_multiplier","%"]],
    ["cagr",["CAGR %","((ending_value / starting_value)^(1 / years) - 1) * 100","%"]],
    ["eoq",["Economic order quantity","SQRT(2 * annual_demand * order_cost / annual_holding_cost)","units"]],
    ["cash-flow-indirect",["Simplified operating cash flow","net_profit + noncash_adjustments - working_capital_increase","₹"]],
    ["invoice-aging",["Overdue balance %","overdue_balance / total_open_balance * 100","%"]],
    ["csv-exception-review",["Amount difference","reference_amount - comparison_amount","₹"]],
    ["prepaid-rollforward",["Closing prepaid balance","opening_prepaid + additions - expense_recognised","₹"]],
    ["cash-forecast-13",["Closing weekly cash","opening_cash + receipts - payments","₹"]]
  ]);

  function createWorkspace(w){
    const d=w.document,getClient=()=>w.FCH_PLATFORM?.client,gate=createGate(getClient);
    let host=null,view=0,draft=null,saved=[],parsed=null,result=null,busy=false,source=null;
    d?.querySelector?.("#fchCurrency")?.addEventListener("change",()=>{if(visible()&&result!==null)resetResult()});
    const denomination=()=>d.querySelector("#fchCurrency")?.value||source?.currency||"INR";
    const display=n=>new Intl.NumberFormat(w.FCH_CURRENCY?.choices?.[denomination()]?.[1]||"en-IN",{maximumSignificantDigits:12}).format(n);
    const visible=()=>!!host&&host.isConnected&&d.querySelector(".fch-formula-page")===host;
    const q=s=>host?.querySelector(s);
    const el=(tag,cls,text)=>{const n=d.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=String(text);return n};
    const setStatus=(message,error=false)=>{if(!visible())return;const n=q(".formula-status");if(n){n.textContent=message;n.classList.toggle("formula-error",error)}};
    const invalidate=()=>{gate.reset();view++;draft=null;parsed=null;result=null;saved=[];busy=false};
    function addCSS(){if(d.getElementById("fch-formula-styles"))return;const link=el("link");link.id="fch-formula-styles";link.rel="stylesheet";link.href="fincraft-formula.css";d.head.appendChild(link)}
    function baseHeader(){return '<header class="formula-title">'+(source?'<div class="formula-context"><button type="button" class="formula-return">← Back to tool</button><span class="formula-context-label"></span></div>':'')+'<p class="formula-kicker">'+(source?'CUSTOM FORMULA / ACCOUNT TOOL':'DATA STUDIO / ACCOUNT TOOL')+'</p><h1>Make your formula.</h1><p>Build a reusable calculation around the numbers that matter to you.</p>'+(source?'<p class="formula-context-help">Create a separate formula. Current tool values are not transferred.</p>':'')+'</header>'}
    function wireContext(){
      if(!source||!visible())return;
      const label=q(".formula-context-label"),back=q(".formula-return");
      label.textContent=source.title;back.setAttribute("aria-label","Back to "+source.title);
      back.addEventListener("click",()=>{
        const id=source?.id;if(!id)return;
        invalidate();source=null;
        if(typeof w.FCH_APP?.renderTool==="function")w.FCH_APP.renderTool(id);
        else w.FCH_APP?.openPage?.("tools");
      });
    }
    function locked(message="Sign in to build and save your own formulas."){
      if(!visible())return;
      host.innerHTML=baseHeader()+'<section class="formula-locked"><span class="formula-lock" aria-hidden="true">⌑</span><h2>Your private formula workspace</h2><p class="formula-lock-message"></p><button type="button" class="button button-primary formula-signin">Sign in ↗</button><p class="formula-subtle">Your formulas and inputs are kept with your account, not in the guest workspace.</p></section>';
      wireContext();q(".formula-lock-message").textContent=message;
      q(".formula-signin").addEventListener("click",()=>w.FCH_PLATFORM?.showAuth?.("login"));
      if(!w.FCH_PLATFORM){q(".formula-signin").disabled=true;q(".formula-lock-message").textContent="Account services are unavailable. Please refresh and try again."}
    }
    function checking(){if(visible()){host.innerHTML=baseHeader()+'<section class="formula-locked" role="status"><p>Checking your account…</p></section>';wireContext()}}
    function blank(){return {...defaults,values:Object.create(null)}}
    async function verifyCurrent(ticketView,entry=false){
      const t=await gate.verify();if(ticketView!==view||!visible())return null;
      if(!t){invalidate();locked(entry?"Sign in to build and save your own formulas.":"Your account could not be verified. Sign in to use this tool.");return null}
      return t;
    }
    async function start(){
      const currentView=view;
      // Session candidates are a display optimization only, never an auth grant.
      // A known guest can see the lock without performing any private/auth request.
      if(w.FCH_PLATFORM?.hasSessionCandidate?.()===false){locked();return}
      checking();
      const t=await verifyCurrent(currentView,true);if(!t||!gate.current(t)||currentView!==view)return;
      draft=blank();renderEditor();await loadSaved(t,currentView);
    }
    function open(){source=null;mount()}
    function openFromTool(toolId,title,currency){
      if(typeof toolId!=="string"||!/^[a-z0-9][a-z0-9-]{0,63}$/.test(toolId)||toolId===ID){open();return}
      source={id:toolId,currency:w.FCH_CURRENCY?.valid(currency)?currency:"INR",title:typeof title==="string"&&title.trim()?title.trim().slice(0,120):"Finance tool"};
      mount();
    }
    function mount(){
      const main=d.querySelector("#mainContent");if(!main)return;
      invalidate();addCSS();host=el("section","fch-formula-page");main.replaceChildren(host);host.scrollIntoView?.({block:"start"});
      // A browser session is untrusted until Supabase Auth verifies the user.
      start().catch(()=>{if(visible()){invalidate();locked("Account verification is temporarily unavailable.")}});
    }
    function authChanged({clearContext=false}={}){
      const wasVisible=visible();invalidate();
      if(clearContext)source=null;
      if(wasVisible){checking();setTimeout(()=>{if(visible())start().catch(()=>{if(visible())locked("Account verification is unavailable.")})},0)}
    }
    function formValues(){
      draft.name=q("#formula-name").value.trim().slice(0,80);
      draft.expression=q("#formula-expression").value.trim().slice(0,512);
      draft.unit=q("#formula-unit").value.trim().slice(0,24);
      q(".formula-variables").querySelectorAll("input").forEach(n=>{
        if(n.value!=="")draft.values[n.dataset.variable]=n.value;
        else delete draft.values[n.dataset.variable];
      });
    }
    function resetResult(){result=null;if(!visible())return;q(".report-actions")?.remove();q(".formula-result-number").textContent="XXX";q(".formula-result-unit").textContent="";q(".formula-save").disabled=true}
    function setBusy(v){busy=v;if(!visible())return;for(const n of host.querySelectorAll(".formula-verify,.formula-calculate,.formula-example,.formula-saved-item,.formula-reload"))n.disabled=v;const save=q(".formula-save");if(save)save.disabled=v||result===null}
    function renderVariables(){
      const target=q(".formula-variables");target.replaceChildren();
      if(!parsed.variables.length){target.appendChild(el("p","formula-subtle","This formula uses fixed numbers; no variable inputs are needed."));return}
      for(const name of parsed.variables){
        const field=el("label","formula-field");field.appendChild(el("span","",name.replace(/_/g," ")));
        const input=el("input");input.type="number";input.step="any";input.inputMode="decimal";input.dataset.variable=name;input.placeholder="Enter value";input.setAttribute("aria-label",name);
        if(own(draft.values,name))input.value=draft.values[name];field.appendChild(input);target.appendChild(field);
      }
    }
    function prepare(){
      formValues();resetResult();parsed=parse(draft.expression);renderVariables();
      setStatus(parsed.variables.length?"Enter the values below, then calculate.":"The expression is ready. Calculate to see the result.");
    }
    function renderEditor(){
      if(!visible()||!draft)return;
      host.innerHTML=baseHeader()+
        '<div class="formula-grid"><section class="formula-card"><h2>1. Define your formula</h2>'+
        '<label class="formula-field"><span>Formula name</span><input id="formula-name" maxlength="80" placeholder="e.g. Net profit margin"></label>'+
        '<label class="formula-field"><span>Expression</span><textarea id="formula-expression" maxlength="512" rows="3" spellcheck="false" placeholder="(revenue - cost) / revenue * 100"></textarea></label>'+
        '<label class="formula-field"><span>Result unit (optional)</span><input id="formula-unit" maxlength="24" placeholder="%, ₹, units"></label>'+
        '<p class="formula-subtle">Use +, -, *, /, ^ and parentheses. Enter percentages as a number divided by 100. Functions: ABS, SQRT, POW, MIN, MAX, ROUND, LN, LOG10.</p>'+
        '<div class="formula-examples"><span>Try an example</span><div class="formula-example-buttons"></div></div>'+
        '<button type="button" class="button button-primary formula-verify">Set variables →</button>'+
        '<h2 class="formula-step">2. Enter inputs</h2><div class="formula-variables"><p class="formula-subtle">Set variables after writing your expression.</p></div>'+
        '<button type="button" class="button button-primary formula-calculate">Run calculation</button><p class="formula-status" role="status" aria-live="polite"></p></section>'+
        '<aside class="formula-card formula-output"><h2>Result</h2><div class="formula-result"><strong class="formula-result-number">XXX</strong><span class="formula-result-unit"></span></div>'+
        '<button type="button" class="button button-secondary formula-save" disabled>Save to my formulas</button><p class="formula-subtle">Saved calculations include the formula, inputs and result. Only your account can retrieve them.</p>'+
        '<div class="formula-saved-head"><h2>My formulas</h2><button type="button" class="formula-reload">Refresh</button></div><div class="formula-saved-list" aria-live="polite"><p class="formula-subtle">Loading your formulas…</p></div></aside></div>';
      wireContext();q("#formula-name").value=draft.name;q("#formula-expression").value=draft.expression;q("#formula-unit").value=draft.unit;
      const related=source&&starters.get(source.id), options=related?[related,...examples.filter(e=>e[0]!==related[0])]:examples;
      for(const [label,expression,baseUnit] of options){const unit=baseUnit==="₹"&&source?.currency&&source.currency!=="INR"?source.currency:baseUnit;
        const b=el("button","formula-example",related&&label===related[0]?"Related starter: "+label:label);b.type="button";q(".formula-example-buttons").appendChild(b);
        b.addEventListener("click",()=>action(async()=>{draft={name:label,expression,unit,values:Object.create(null)};q("#formula-name").value=label;q("#formula-expression").value=expression;q("#formula-unit").value=unit;prepare()}));
      }
      q(".formula-verify").addEventListener("click",()=>action(async()=>prepare()));
      q(".formula-calculate").addEventListener("click",()=>action(async()=>{
        formValues();resetResult();parsed=parse(draft.expression);renderVariables();
        const values=Object.create(null);
        for(const name of parsed.variables){
          const raw=draft.values[name];if(typeof raw!=="string"||!raw.trim())throw Error("Enter a value for "+name+".");
          const val=Number(raw);values[name]=bounded(val);
        }
        result=evaluate(parsed,values);q(".formula-result-number").textContent=display(result);q(".formula-result-unit").textContent=draft.unit;
        w.FCH_REPORTS?.mount(q(".formula-result"),ID,denomination(),{name:draft.name,expression:draft.expression,unit:draft.unit,values,result});
        setStatus("Calculation complete.");
      }));
      q(".formula-save").addEventListener("click",()=>action(async(t,v)=>{
        if(result===null)throw Error("Calculate a result before saving.");
        formValues();if(!draft.name)throw Error("Give this formula a name before saving.");
        const values=Object.create(null);for(const name of parsed.variables)values[name]=draft.values[name];
        const payload={user_id:t.uid,tool_id:ID,title:draft.name,category:"Data Studio",summary:display(result)+(draft.unit?" "+draft.unit:""),input_data:{version:1,expression:draft.expression,unit:draft.unit,values},output_data:{result}};
        const {data,error}=await t.client.from("fch_saved_calculations").insert(payload).select("id").single();
        if(v!==view||!visible()||!gate.current(t))return;
        if(error||!data?.id)throw Error("Could not confirm the save. Try again.");
        setStatus("Saved to your account.");await loadSaved(t,v);
      }));
      q(".formula-reload").addEventListener("click",()=>action(loadSaved));
      host.addEventListener("input",inputChanged);
      renderSaved();
    }
    function inputChanged(e){
      if(!draft||!visible())return;
      if(e.target.matches("#formula-expression")){parsed=null;draft.values=Object.create(null);q(".formula-variables").replaceChildren(el("p","formula-subtle","Expression changed. Set variables again."))}
      if(e.target.matches("#formula-name,#formula-expression,#formula-unit,.formula-variables input"))resetResult();
    }
    async function action(fn){
      if(busy||!draft||!visible())return;
      const currentView=view;setBusy(true);
      try{const t=await verifyCurrent(currentView);if(!t||!gate.current(t)||currentView!==view)return;await fn(t,currentView)}
      catch(e){if(currentView===view&&visible())setStatus(e.message||"Could not complete this step.",true)}
      finally{if(currentView===view&&visible()&&draft)setBusy(false)}
    }
    async function loadSaved(t,v){
      if(!gate.current(t)||v!==view||!visible())return;
      const list=q(".formula-saved-list");
      try{
        const {data,error}=await t.client.from("fch_saved_calculations").select("id,title,input_data,output_data,created_at").eq("user_id",t.uid).eq("tool_id",ID).order("created_at",{ascending:false}).limit(50);
        if(!gate.current(t)||v!==view||!visible())return;
        if(error)throw Error("Could not load your saved formulas.");
        saved=Array.isArray(data)?data:[];renderSaved();
      }catch(e){if(gate.current(t)&&v===view&&visible()){saved=[];list.replaceChildren(el("p","formula-subtle","Saved formulas could not be loaded. Select Refresh to try again."))}}
    }
    function renderSaved(){
      const list=q(".formula-saved-list");if(!list)return;list.replaceChildren();
      if(!saved.length){list.appendChild(el("p","formula-subtle","No saved formulas yet."));return}
      for(const row of saved){
        const b=el("button","formula-saved-item");b.type="button";b.appendChild(el("strong","",String(row.title||"Untitled formula").slice(0,80)));b.appendChild(el("span","",typeof row.input_data?.expression==="string"?row.input_data.expression.slice(0,512):"Saved formula"));
        // Data from the database still remains untrusted text. It is never HTML.
        list.appendChild(b);b.addEventListener("click",()=>action(async()=>{
          const raw=row.input_data;if(!raw||typeof raw.expression!=="string")throw Error("This saved formula could not be opened.");
          const restored=parse(raw.expression),values=Object.create(null);
          for(const k of restored.variables){if(raw.values&&own(raw.values,k)&&typeof raw.values[k]==="string"&&raw.values[k].length<=80&&Number.isFinite(Number(raw.values[k])))values[k]=raw.values[k]}
          draft={name:String(row.title||"").slice(0,80),expression:raw.expression,unit:typeof raw.unit==="string"?raw.unit.slice(0,24):"",values};
          q("#formula-name").value=draft.name;q("#formula-expression").value=draft.expression;q("#formula-unit").value=draft.unit;parsed=restored;resetResult();renderVariables();setStatus("Saved formula opened. Review inputs and calculate again.");
        }));b.disabled=busy;
      }
    }
    return {tools,open,openFromTool,authChanged};
  }
  return {tools,parse,evaluate,createGate,createWorkspace,starters};
});
