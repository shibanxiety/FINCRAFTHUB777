# Finance toolkit expansion

Five new working tools extend the existing static FincraftHub app:

- **Bank Reconciliation** — adjusted statement and cash book, paise-accurate difference, evidence-based adjustments; signed overdraft balances.
- **DuPont ROE Analysis** — net margin, turnover and equity multiplier using average opening/closing balances; signed PAT, positive average assets/equity.
- **CAGR Calculator** — annualised and cumulative growth (no interim cash flows); supports fractional period and zero ending value.
- **Economic Order Quantity** — fixed-order-cost and carrying-cost EOQ, average stock, annual relevant costs, working-day replenishment interval and reorder point with safety stock.
- **Cash Flow Statement** — simplified indirect-method operating bridge, investing/financing receipts and payments, exchange-rate effect, expected closing cash and discrepancy. Not a statutory reporting template.

All values shown initially are explicitly labelled illustrative assumptions, not real market/company data. Calculations run locally. Currency reconciliation uses integer paise; input and aggregate precision are checked. Other calculators reject non-finite outputs, missing required values and mathematically unsuitable inputs.

`fincraft-expansion.js` is an isolated browser/Node module. The loader prepends it to the existing concatenated finance workspace source. `fincraft-part-00.txt` registers metadata and invokes extension config and results only for the new IDs; the original calculator dispatcher still handles every existing tool. Overview, navigation, global search, category filter, reset and saved work use the existing app entry points. Account sync/database behavior is unchanged.

Run dependency-free tests:
```sh
node --test tests/fincraft-expansion.test.cjs
```

The tests cover independently worked examples, invalid inputs and actual concatenated entry-point behavior in a lightweight DOM harness. Perform visual/mobile and production-browser smoke testing separately.

## Scope and accounting assumptions

- Bank reconciliation assumes both balances use one sign convention; timing differences do not change the books. Enter amounts to rupees and paise and investigate discrepancies rather than force a balancing entry.
- DuPont averages two balance-sheet points and assumes PAT and equity use a consistent ownership basis; it excludes negative equity balances.
- CAGR is geometric growth between two values, not an investment-return model with deposits/withdrawals.
- EOQ assumes stable annual demand, unit holding costs, replenishment lead time and fixed cost per order; purchase price and quantity discounts are not modelled.
- Indirect cash flow begins from PAT, uses signed net changes in operating assets minus liabilities, treats investing/financing cash at receipts less payments, and shows the exchange-rate effect separately. Classification policy must be applied consistently, and noncash investing/financing is excluded. No claim of accounting, tax or investment advice or compliance.
