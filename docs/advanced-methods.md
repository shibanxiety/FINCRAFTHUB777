# Calculator methods

Basic is the original calculator with its original default values. Advanced is a distinct model in five calculators. Switching methods initializes that method's default assumptions. Saved work stores the method and all of its input fields, and older Basic snapshots still reopen.

- **Break-even**: weighted composite bundle for two products with fixed integer sales mix, including target-profit bundles and product-specific quantities.
- **DCF**: explicit annual FCFF and selection of Gordon growth or exit EV/EBITDA multiple. 3×3 WACC/terminal-assumption sensitivity reports implied equity value per share. Terminal EBITDA or growth and multipliers are user assumptions. Not investment advice.
- **Ratios**: three-factor DuPont decomposition with average opening/closing assets and equity. The model requires non-negative balances and positive average equity, average assets and revenue.
- **NPV**: modified IRR at separately specified finance/reinvestment rates plus discounted payback and cumulative PV schedule. Five-year forecast; interpolation assumes flows during the recovery year.
- **Loan**: compare baseline, retain EMI/reduce tenure and retain remaining tenure/reduce EMI after a single principal prepayment. A fixed upfront fee and prepayment fee are user assumptions. CSV includes each repayment schedule. The annualized cash-flow IRR is monthly IRR × 12, not statutory APR. No rate resets, bank-specific charges, tax, lender rounding, multiple or recurring prepayments.

User demand for the loan model: [car-loan prepayment discussion](https://www.reddit.com/r/personalfinanceindia/comments/1ybpgut/advice_on_finishing_car_loan_early/) and [loan charges, APR and EMI/tenure choices discussion](https://www.reddit.com/r/personalfinanceindia/comments/1yrs6k4/7_things_to_verify_before_signing_a_loan/). These discussions inform the product feature, not formula rules.

Run `node tests/advanced-methods-node.cjs` and `node tests/finance-calculators-node.cjs`. The advanced test concatenates the real main scripts; its synthetic DOM checks mode selection, independent known outputs, validation and snapshot round trips, but it is not a visual browser test.
