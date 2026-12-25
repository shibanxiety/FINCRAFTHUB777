/* Five finance workbenches. Pure functions are exported in Node and browser. */
(function(root,factory){
  const api=factory();
  if(typeof module==="object"&&module.exports) module.exports=api;
  else root.FCH_EXPANSION=api;
})(typeof window==="object"?window:globalThis,function expansionFactory() {
  "use strict";
  const tools = [
    ["bank-reconciliation","Bank Reconciliation","Accounting","▤","Reconcile cash book and bank statement balances, identify timing items and book-side adjustments.","BRS · CASH BOOK",1,0],
    ["dupont-roe","DuPont ROE Analysis","Accounting","▤","Break return on equity into profit margin, asset turnover and financial leverage.","ROE · PROFIT DRIVERS",1,0],
    ["cagr","CAGR Calculator","Valuation","◈","Calculate the annualised growth rate between two observations without intervening cash flows.","ANNUALISED GROWTH",1,0],
    ["eoq","Economic Order Quantity","Costing","⌗","Estimate optimal order size, replenishment frequency, ordering and holding costs, and reorder point.","INVENTORY · REORDER POINT",1,0],
    ["cash-flow-indirect","Cash Flow Statement","Accounting","▤","Build a simplified indirect-method cash flow statement and reconcile closing cash.","INDIRECT METHOD · CASH FLOW",1,0]
  ];
  const defs = {
    "bank-reconciliation": {
      sections:[["01 / BANK STATEMENT",[
        ["brStatement","Ending bank statement balance",10000,"₹","Enter a negative balance for an overdraft."],
        ["brTransit","Deposits not yet credited",2000,"₹"],
        ["brOutstanding","Payments not yet debited",1500,"₹"],
        ["brBankError","Bank statement error correction",0,"₹","Signed amount: increases +, decreases −."]
      ]],["02 / CASH BOOK",[
        ["brBook","Ending cash book bank balance",10300,"₹","Enter a negative balance for an overdraft."],
        ["brCredit","Bank credits not yet in books",300,"₹"],
        ["brDebit","Bank debits not yet in books",100,"₹"],
        ["brBookError","Cash book error correction",0,"₹","Signed amount: increases +, decreases −."]
      ]]],
      method:"Adjusted bank statement = statement balance + deposits in transit − outstanding payments + bank errors. Adjusted cash book = cash book balance + unrecorded bank credits − unrecorded bank debits + book errors. Unexplained difference = adjusted statement − adjusted cash book. The amounts are reconciled to two decimal places."
    },
    "dupont-roe": {
      sections:[["01 / PERIOD PERFORMANCE",[
        ["dpSales","Revenue for the period",1000000,"₹"],
        ["dpProfit","Net profit after tax",120000,"₹","Enter a negative value for a loss."]
      ]],["02 / CAPITAL BASE",[
        ["dpAssetsOpen","Opening total assets",800000,"₹"],
        ["dpAssetsClose","Closing total assets",1200000,"₹"],
        ["dpEquityOpen","Opening shareholders’ equity",400000,"₹"],
        ["dpEquityClose","Closing shareholders’ equity",600000,"₹"]
      ]]],
      method:"Three-step DuPont ROE = (PAT ÷ Revenue) × (Revenue ÷ Average assets) × (Average assets ÷ Average equity). Average balances = (opening + closing) ÷ 2. Use consistent period data and equity attributable to the same profit base. Non-positive equity is outside this tool’s scope."
    },
    "cagr": {
      sections:[["01 / OPENING AND CLOSING VALUES",[
        ["cgStart","Starting value",100000,"₹","Must be strictly positive."],
        ["cgEnd","Ending value",121000,"₹","Zero is allowed, negative values are not."],
        ["cgYears","Elapsed years",2,"years","A fractional year is permitted, e.g. 0.5."]
      ]]],
      method:"CAGR = [(Ending value ÷ Starting value)^(1 ÷ years) − 1] × 100. Total growth = (Ending ÷ Starting − 1) × 100. This assumes no intervening cash flows; it is not a money-weighted investment return."
    },
    "eoq": {
      sections:[["01 / ANNUAL VOLUME AND COSTS",[
        ["eoqDemand","Annual demand",10000,"units"],
        ["eoqOrder","Fixed cost per purchase order",200,"₹ / order"],
        ["eoqHold","Annual holding cost",4,"₹ / unit / year"]
      ]],["02 / REPLENISHMENT",[
        ["eoqDays","Working days in year",250,"days","Integer from 1 to 366."],
        ["eoqLead","Supplier lead time",5,"working days"],
        ["eoqSafety","Safety stock",100,"units"]
      ]]],
      method:"EOQ = √(2 × annual demand × order cost ÷ annual holding cost per unit). Annual ordering cost = annual demand ÷ EOQ × order cost. Annual holding cost = (EOQ ÷ 2 + safety stock) × holding cost. Reorder point = demand per working day × lead time + safety stock. Constant demand, costs and lead time are assumed."
    },
    "cash-flow-indirect": {
      sections:[["01 / OPERATING CASH FLOW",[
        ["cfIndPat","Profit after tax",200000,"₹","Enter loss as a negative amount."],
        ["cfIndDA","Depreciation and amortisation",50000,"₹"],
        ["cfIndOther","Other operating profit-to-cash adjustments",10000,"₹","Signed amount; include tax paid vs accrued and other noncash adjustments here when not in working capital."],
        ["cfIndNonop","Non-operating losses (+) / gains (−)",-5000,"₹","Adjust amounts included in profit but classified in investing or financing."],
        ["cfIndAssets","Change in operating current assets",20000,"₹","Closing minus opening, excluding cash and non-operating items."],
        ["cfIndLiab","Change in operating current liabilities",15000,"₹","Closing minus opening, excluding borrowings and non-operating items."]
      ]],["02 / INVESTING AND FINANCING CASH FLOW",[
        ["cfIndInvestIn","Investing cash receipts",30000,"₹"],
        ["cfIndInvestOut","Investing cash payments",100000,"₹"],
        ["cfIndFinanceIn","Financing cash receipts",50000,"₹"],
        ["cfIndFinanceOut","Financing cash payments",20000,"₹"]
      ]],["03 / CASH RECONCILIATION",[
        ["cfIndOpening","Opening cash and cash equivalents",80000,"₹"],
        ["cfIndFx","Exchange-rate effect on cash", -1000,"₹","Signed amount, if applicable."],
        ["cfIndClosing","Reported closing cash and cash equivalents",289000,"₹"]
      ]]],
      method:"CFO = PAT + depreciation/amortisation + other signed adjustments + non-operating losses (less gains) − increase in operating current assets + increase in operating current liabilities. Investment and financing flows are receipts less payments. Expected closing cash = opening cash + CFO + investing + financing + exchange-rate effect. This is a simplified analytical bridge, not a statutory reporting template. Enter cash flows using a consistent classification policy."
    }
  };
  const requireNumber = (n,label) => {
    if (typeof n !== "number" || !Number.isFinite(n)) throw new Error(label+" must be a finite number.");
    return n;
  };
  const nonnegative = (n,label) => {
    requireNumber(n,label);
    if (n < 0) throw new Error(label+" cannot be negative.");
    return n;
  };
  const positive = (n,label) => {
    requireNumber(n,label);
    if (!(n > 0)) throw new Error(label+" must be greater than zero.");
    return n;
  };
  function paise(n,label,signed=false) {
    (signed ? requireNumber : nonnegative)(n,label);
    // Keep each input and the eventual sum exactly representable as integer paise.
    const scaled = n*100, rounded = Math.round(scaled);
    if (!Number.isSafeInteger(rounded) || Math.abs(scaled-rounded) > Math.max(0.000001, Math.abs(scaled)*Number.EPSILON*2)) {
      throw new Error(label+" must be a valid amount with at most two decimal places.");
    }
    return rounded;
  }
  function sumPaise(...xs) {
    let sum=0;
    for (const x of xs) {
      sum+=x;
      if(!Number.isSafeInteger(sum)) throw new Error("Combined amounts exceed the supported precision.");
    }
    return sum;
  }
  const toRupees = n=>n/100;
  function finiteOutput(o) {
    for(const n of Object.values(o)) if(typeof n==="number"&&!Number.isFinite(n)) throw new Error("The calculation exceeds the supported numeric range.");
    return o;
  }
  function bank(v) {
    const statement=paise(v.brStatement,"Bank statement balance",true),
      transit=paise(v.brTransit,"Deposits not yet credited"), outstanding=paise(v.brOutstanding,"Outstanding payments"), bankError=paise(v.brBankError,"Bank statement error correction",true),
      book=paise(v.brBook,"Cash book bank balance",true), credit=paise(v.brCredit,"Unrecorded bank credits"), debit=paise(v.brDebit,"Unrecorded bank debits"), bookError=paise(v.brBookError,"Cash book error correction",true);
    const bankAdj=sumPaise(statement,transit,-outstanding,bankError), bookAdj=sumPaise(book,credit,-debit,bookError), diff=sumPaise(bankAdj,-bookAdj);
    return {bankAdj:toRupees(bankAdj),bookAdj:toRupees(bookAdj),difference:toRupees(diff),bookAdjustment:toRupees(sumPaise(credit,-debit,bookError)),bankAdjustment:toRupees(sumPaise(transit,-outstanding,bankError)),reconciled:diff===0};
  }
  function dupont(v){
    const rev=positive(v.dpSales,"Revenue"), profit=requireNumber(v.dpProfit,"Net profit"),
      openingAssets=nonnegative(v.dpAssetsOpen,"Opening assets"), closingAssets=nonnegative(v.dpAssetsClose,"Closing assets"),
      openingEquity=nonnegative(v.dpEquityOpen,"Opening equity"), closingEquity=nonnegative(v.dpEquityClose,"Closing equity"),
      assets=positive(openingAssets/2+closingAssets/2,"Average assets"), equity=positive(openingEquity/2+closingEquity/2,"Average equity");
    const margin=profit/rev, turnover=rev/assets, leverage=assets/equity;
    return finiteOutput({assets,equity,margin:margin*100,turnover,leverage,roa:profit/assets*100,roe:margin*turnover*leverage*100});
  }
  function cagr(v){
    const start=positive(v.cgStart,"Starting value"), end=nonnegative(v.cgEnd,"Ending value"), years=positive(v.cgYears,"Elapsed years");
    const logRatio=end===0?-Infinity:Math.log(end)-Math.log(start);
    return finiteOutput({annual:Math.expm1(logRatio/years)*100,total:Math.expm1(logRatio)*100,factor:end/start});
  }
  function eoq(v){
    const demand=positive(v.eoqDemand,"Annual demand"), order=positive(v.eoqOrder,"Order cost"), hold=positive(v.eoqHold,"Annual holding cost"), days=positive(v.eoqDays,"Working days"), lead=nonnegative(v.eoqLead,"Lead time"), safety=nonnegative(v.eoqSafety,"Safety stock");
    if(!Number.isInteger(days)||days>366) throw new Error("Working days must be a whole number from 1 to 366.");
    const quantity=Math.exp((Math.log(2)+Math.log(demand)+Math.log(order)-Math.log(hold))/2);
    if (!(quantity>0)) throw new Error("The calculated quantity is outside the supported range.");
    const orders=demand/quantity, daily=demand/days, average=quantity/2+safety, ordering=orders*order, holding=average*hold;
    return finiteOutput({quantity,orders,daysBetween:days/orders,average,ordering,holding,total:ordering+holding,reorder:daily*lead+safety});
  }
  function cashflow(v) {
    const pat=paise(v.cfIndPat,"Profit after tax",true), da=paise(v.cfIndDA,"Depreciation and amortisation"),
      other=paise(v.cfIndOther,"Other profit-to-cash adjustments",true), nonop=paise(v.cfIndNonop,"Non-operating adjustments",true),
      assets=paise(v.cfIndAssets,"Change in operating current assets",true), liabilities=paise(v.cfIndLiab,"Change in operating current liabilities",true),
      investmentsIn=paise(v.cfIndInvestIn,"Investing cash receipts"), investmentsOut=paise(v.cfIndInvestOut,"Investing cash payments"),
      financeIn=paise(v.cfIndFinanceIn,"Financing cash receipts"), financeOut=paise(v.cfIndFinanceOut,"Financing cash payments"),
      opening=paise(v.cfIndOpening,"Opening cash"), fx=paise(v.cfIndFx,"Exchange-rate effects",true), closing=paise(v.cfIndClosing,"Reported closing cash");
    const cfo=sumPaise(pat,da,other,nonop,-assets,liabilities), cfi=sumPaise(investmentsIn,-investmentsOut), cff=sumPaise(financeIn,-financeOut),
      change=sumPaise(cfo,cfi,cff), expected=sumPaise(opening,change,fx), diff=sumPaise(expected,-closing);
    return {operating:toRupees(cfo),investing:toRupees(cfi),financing:toRupees(cff),netFlows:toRupees(change),cashChange:toRupees(sumPaise(change,fx)),expectedClosing:toRupees(expected),reportedClosing:toRupees(closing),difference:toRupees(diff),reconciled:diff===0};
  }
  const calculations={"bank-reconciliation":bank,"dupont-roe":dupont,"cagr":cagr,"eoq":eoq,"cash-flow-indirect":cashflow};
  function config(id,ui){
    const def=defs[id]; if(!def) return null;
    return {f:'<p class="field-hint">Illustrative inputs — replace with your own figures before using the result.</p><div class="tool-form-grid">'+
      def.sections.map(([heading,fields])=>ui.section(heading)+fields.map(f=>ui.field(...f)).join("")).join("")+'</div>',m:def.method};
  }
  function output(id,v,o,{metric,results,F,M,currencyCode}){
    const percent=n=>F(n)+"%", factor=n=>F(n)+"x";
    const table=(rows)=>'<div class="budget-table-wrap"><table class="data-table"><thead><tr><th>RECONCILIATION</th><th>AMOUNT ('+(currencyCode?.()||"INR")+')</th></tr></thead><tbody>'+rows.map(([label,amount])=>'<tr><td>'+label+'</td><td>'+M(amount)+'</td></tr>').join("")+'</tbody></table></div>';
    switch(id){
      case"bank-reconciliation":
        results([metric("Reconciliation",o.reconciled?"Balanced":"Unreconciled"),metric("Adjusted bank balance",M(o.bankAdj)),metric("Adjusted cash book",M(o.bookAdj)),metric("Unexplained difference",M(o.difference),"Bank less books"),metric("Net cash book adjustment",M(o.bookAdjustment)),metric("Net bank-side adjustment",M(o.bankAdjustment))],
          (o.reconciled?"Adjusted balances agree to two decimal places.":"Investigate the remaining difference. Do not force a balancing adjustment.")+" Book-side entries should be supported by evidence; timing differences alone do not require book entries. "+
          table([["Bank statement balance",v.brStatement],["Deposits in transit",v.brTransit],["Outstanding payments",-v.brOutstanding],["Bank errors",v.brBankError],["Adjusted bank balance",o.bankAdj],["Cash book balance",v.brBook],["Unrecorded credits",v.brCredit],["Unrecorded debits",-v.brDebit],["Book errors",v.brBookError],["Adjusted cash book",o.bookAdj]]),o.reconciled?"RECONCILED":"REVIEW DIFFERENCE"); break;
      case"dupont-roe":
        results([metric("Return on equity",percent(o.roe)),metric("Net profit margin",percent(o.margin),"Profit / revenue"),metric("Asset turnover",factor(o.turnover),"Revenue / average assets"),metric("Equity multiplier",factor(o.leverage),"Average assets / average equity"),metric("Return on assets",percent(o.roa)),metric("Average shareholders’ equity",M(o.equity))],
          "Return on equity = "+percent(o.margin)+" × "+factor(o.turnover)+" × "+factor(o.leverage)+". Higher leverage can magnify returns and losses. Compare with prior periods or similar businesses; use the unrounded figures for exact reconciliation."); break;
      case"cagr":
        results([metric("Compound annual growth rate",percent(o.annual)),metric("Total growth",percent(o.total)),metric("Ending / starting value",factor(o.factor)),metric("Elapsed years",F(v.cgYears))],
          "CAGR expresses the constant annual rate connecting the starting and ending values. It does not measure interim volatility, cash flows or the likelihood of future growth."); break;
      case"eoq":
        results([metric("Economic order quantity",F(o.quantity),"Units per order (theoretical)"),metric("Reorder point",F(o.reorder),"Units including safety stock"),metric("Orders per year",F(o.orders)),metric("Interval between orders",F(o.daysBetween),"Working days"),metric("Average inventory",F(o.average),"Units incl. safety stock"),metric("Annual ordering cost",M(o.ordering)),metric("Annual holding cost",M(o.holding)),metric("Annual relevant cost",M(o.total),"Excludes purchase cost")],
          "The theoretical EOQ minimises ordering and holding cost under the stated assumptions. Round to practical order units or pack sizes as needed. Review demand variability, replenishment constraints and supplier quantity discounts separately."); break;
      case"cash-flow-indirect":
        results([metric("Operating cash flow",M(o.operating)),metric("Investing cash flow",M(o.investing)),metric("Financing cash flow",M(o.financing)),metric("Net change after exchange-rate effect",M(o.cashChange)),metric("Calculated closing cash",M(o.expectedClosing)),metric("Reported closing cash",M(o.reportedClosing)),metric("Unexplained difference",M(o.difference),"Calculated less reported")],
          (o.reconciled?"Calculated cash agrees with reported cash.":"Investigate the unexplained cash difference.")+" Ensure consistent treatment of interest, dividends, tax and cash equivalents; exclude non-cash investing/financing transactions. "+
          table([["Profit after tax",v.cfIndPat],["Depreciation and amortisation",v.cfIndDA],["Other adjustments",v.cfIndOther],["Non-operating adjustments",v.cfIndNonop],["Change in current assets",-v.cfIndAssets],["Change in current liabilities",v.cfIndLiab],["Net cash from operating activities",o.operating],["Investing receipts",v.cfIndInvestIn],["Investing payments",-v.cfIndInvestOut],["Net investing cash flow",o.investing],["Financing receipts",v.cfIndFinanceIn],["Financing payments",-v.cfIndFinanceOut],["Net financing cash flow",o.financing],["Net cash flows",o.netFlows],["Exchange-rate effect",v.cfIndFx],["Opening cash",v.cfIndOpening],["Calculated closing cash",o.expectedClosing],["Reported closing cash",o.reportedClosing],["Unexplained difference",o.difference]]),o.reconciled?"RECONCILED":"REVIEW DIFFERENCE"); break;
    }
  }
  function run(id,ui){
    if(!calculations[id]) return false;
    try {
      const values={};
      for(const [,fields] of defs[id].sections){
        for(const [key,label] of fields){
          const control=ui.$("#"+key), raw=control?.value;
          if(typeof raw!=="string"||raw.trim()===""||control?.validity?.badInput) throw new Error(label+" is required.");
          const value=Number(raw);
          requireNumber(value,label);
          values[key]=value;
        }
      }
      output(id,values,calculations[id](values),ui);
    }catch(error){
      // Validation messages above contain only trusted labels; escape unexpected error text.
      const msg=String(error?.message||"Check the inputs.").replace(/[&<>]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[c]));
      ui.results([ui.metric("Result","—")],msg,"CHECK INPUTS");
    }
    return true;
  }
  return {tools,config,run,calculations};
});
