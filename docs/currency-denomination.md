# Currency denomination

The header currency selector persists a browser-local default (INR initially). Options: INR, USD, EUR, GBP, AED, SGD, JPY, AUD, CAD, CHF, HKD, BDT. This is **not FX conversion**; switching leaves all entered numbers unchanged and recalculates their display. All analytical money calculations retain the original two-decimal precision, including JPY; actual settlement/rounding conventions are separate.

Simple and Advanced monetary fields, formatted money outputs, and authored table captions follow the selected denomination. Ratios, counts, percentages, index values and arbitrary user text remain unchanged. India-specific GST stays INR-only and disables the selector for that tool. Trading Comparables Simple values remain denominated in crore (10 million selected currency units). Chart Studio defaults to generic numeric values; select monetary data units to show the chosen currency. Advanced chart indexes remain unitless while source monetary data is labeled. CSV exports from monetary calculators include an ISO denomination column identifying monetary columns and currency-specific filename. JSON saved-work export preserves tagged snapshots.

Existing saved-work `outputData.currency` stores the ISO code with each result (regular cloud JSON field, no schema change); legacy records without it reopen as INR. Reopening a saved scenario does not change the user's browser default. Unit-neutral chart saves are labeled as such. Formula custom unit strings remain user-defined; contextual money starter examples inherit the selected denomination without transferring any prior inputs. Sign-in gate unchanged.

Browser preference is not synced or used for currency conversion; no external FX feeds, paid dependencies or database migrations. The existing theme preference save no longer hard-codes an unrelated currency value.

Tests: `node --test tests/fincraft-currency.test.cjs tests/fincraft-expansion.test.cjs`; other calculator, platform, formula and Advanced tests continue to run.
