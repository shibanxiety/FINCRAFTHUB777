# Demand-led finance tools (25 December 2026)

Four practical browser-only workflows were selected from recent public discussion of recurring manual finance work. These posts are directional qualitative signals, not a market-size estimate, and promotional replies are not independent customer demand. Example inputs in the UI are explicitly illustrative.

| Tool | Evidence and observed need |
| --- | --- |
| 13-week cash forecast | [r/FPandA, 18 November 2026](https://www.reddit.com/r/FPandA/comments/1xzg6a7/with_rates_creeping_back_up_the_humble_13_week/), practitioner post (+81 votes at research time) and replies describing bottom-up weekly cash forecasts, collection timing and payroll risk. [r/smallbusinessowner, 13–16 October 2026](https://www.reddit.com/r/smallbusinessowner/comments/1x52wpg/retail_store_finance_guidance/), retail owner discussion and spreadsheet workflow replies. |
| AR / AP aging | [r/smallbusiness, 21–23 December 2026](https://www.reddit.com/r/smallbusiness/comments/1ypnioo/how_do_you_track_aging_unpaid_invoices_in_your/), question about unpaid invoice aging, with replies describing current and overdue buckets; some replies disclose software affiliation. [r/Accounting, 16 December 2026](https://www.reddit.com/r/Accounting/comments/1ymgrkq/what_types_of_balance_sheet_accounts_are_you/), question on formal balance-sheet reconciliation and supporting schedules. |
| CSV reconciliation | [r/Bookkeeping, 10 November 2026](https://www.reddit.com/r/Bookkeeping/comments/1xs980a/reality_check_for_me_business_books_manually/), discussion of manual books, bank CSV import, missed/duplicate lines and monthly statement checks. Exact reference matching is deliberately conservative; workflow does not infer matches from common amounts. |
| Prepaid expense schedule | [r/FPandA, 25–26 September 2026](https://www.reddit.com/r/FPandA/comments/1wpd7u9), practitioner replies about contract-level start/end dates, amounts, straight-line monthly allocation and aggregation. |

## Inputs and limits

- CSV is pasted as structured plain text, optional matching header, CRLF accepted, quoted commas and escaped quotes supported; multiline quoted fields are rejected explicitly. 1–500 rows per input and 180,000 characters maximum. Amounts use one consistent currency (INR display), maximum two decimals, no separators or symbols. Monetary calculations work in integer paise with defined safe bounds.
- Aging expects **remaining outstanding** amounts at the chosen as-of date; allocated receipts/payments and credits must already be reflected. It is not an invoice lifecycle ledger. Same party + reference must be unique.
- Reconciliation expects a genuinely shared stable reference. Matches require one row each and equal signed amounts. Duplicate references never auto-match, regardless of totals; compare references/documents manually.
- Prepaid expense schedule models monthly straight-line costs for service starting on the first of a month and assumes payment at service start. For a cost not divisible evenly, allocate residual paise to the earliest months, ensuring exact roll-forward. No tax or statutory advice.
- Cash forecast uses actual expected receipt/payment dates over 91 days from chosen start, signed opening, nonnegative reserve, explicit IN/OUT and nonnegative flow. Out-of-window dates rejected. Weekly closures cannot identify intraweek shortfalls; projected gap is not a borrowing recommendation.
- Each result includes accessible working/detail tables and local CSV downloads. CSV string fields starting with spreadsheet formula-control characters are escaped. Numeric amounts remain numeric.
- All calculation code runs in-browser, no remote lookup or bank access. Guest save remains on the device. Explicit signed-in saves use the existing account-scoped snapshot mechanism; input labels make this clear.

## Test

`node --test tests/fincraft-demand.test.cjs tests/fincraft-expansion.test.cjs`

The first suite covers exact calculation/bucket boundaries, signed reconciliation and duplicate ambiguity, prepaid rounding/reconciliation, forecast horizon/buffer, parser and export injection safety. The existing source integration harness verifies directory counts, dispatcher, results and invalid-input handling through the actual loader ordering.
