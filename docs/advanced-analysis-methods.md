# Advanced analysis calculators

These six models work through FCH_ADV_ANALYSIS.has(id), config(id,{field,section}) and calculate(id,h). All data is entered by the user; defaults are illustrative. No remote calls or financial recommendations.

| Tool | Advanced method | Guardrail |
| --- | --- | --- |
| CAGR | Four actual-dated investor cash flows, XIRR annualized on actual/365 with log-space bisection | Strictly ascending real dates; one conventional sign change only, rejected if ambiguous or numerically out of range. |
| DuPont ROE | Five factors with tax/interest burden, EBIT margin, asset turnover and equity multiplier from average opening/closing balances | Zero EBIT or EBT and nonpositive average denominators rejected. |
| WACC | Peer beta unlevered then relevered at target market-value leverage; CAPM and after-tax borrowing cost | Positive equity; nonnegative debt/risk premium/debt cost and tax range 0–100%; zero debt beta and full tax shield assumed. |
| Trading Comparables | Three peers; weighted mean, median and min/max multiples; target per-share value range for EV/EBITDA and P/E | Excludes nonpositive denominators and zero weights; negative EV excluded for EV/EBITDA. |
| Indirect cash flow | Noncash earnings adjustments, working-capital changes, investing/financing flows, FX and opening-to-reported-closing reconciliation | Differences flagged, not automatically corrected; interest/tax assumed included in operating net income. |
| Chart Studio | Dual-series line chart and index-relative mode; source and plotted values export | Numeric-only CSV; escaped result HTML; positive baseline required for index. |

Regression tests: node tests/advanced-analysis-node.cjs (defaults and independent cases). The Node-style fixtures were also executed directly in a JS isolate, with all assertions passing. Browser wiring is performed by the integration branch.
