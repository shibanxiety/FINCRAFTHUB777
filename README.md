# FincraftHub — Finance Workspace

The application is served from `index.html`. Legacy brochure pages and their unused template assets have been retired; the workspace now opens directly into finance tools.

FincraftHub is an independent browser-based finance workspace for accounting, costing, FP&A, financial modelling, valuation, data analysis and compliance workflows.

## Platform architecture

- **Hosting:** independent Vercel project named `fincrafthub`; FincraftHub does not depend on Azure Static Web Apps.
- **Identity and database:** reuses the existing ReguCalendar Supabase project, preserving current Auth identities and calendar records.
- **Finance modules:** browser-side calculations with account-scoped saved calculation snapshots and workspace preferences in Supabase.
- **ReguCalendar:** embedded compliance calendar backed by the existing published calendar feed and private user calendar events. The full specialist app remains at https://regucalendar.vercel.app/.

## Ready finance tools

### Accounting
- Financial Ratio Analyser
- Depreciation Schedule (SLM and WDV)
- Loan & EMI Calculator
- Working Capital Cycle (DIO, DSO, DPO, cash conversion cycle)
- GST Quick Calculator (inclusive/exclusive, CGST/SGST/IGST and cess)
- Inventory Valuation (FIFO and moving weighted average)

### Costing
- Break-even Analysis
- Cost Sheet Builder
- Material Variance
- Labour Variance, including rate, efficiency and idle-time variances

### FP&A
- Budget vs Actual
- Revenue Forecast
- Three-Statement Model (five-year linked statements and balance checks)
- Scenario & Sensitivity (nine-case revenue and EBITDA matrix)
- MIS Report Builder with CSV export

### Valuation and Data Studio
- DCF Valuation
- NPV & IRR
- WACC & CAPM
- Trading Comparables (EV/EBITDA, EV/Sales and P/E peer medians)
- Chart Studio (bar, line and area charts with SVG/CSV export)

## Data and security

- Supabase Auth is the shared identity provider.
- `fch_saved_calculations` stores each user's saved finance work; RLS restricts access to the owning active account.
- `fch_workspace_preferences` stores account-specific interface preferences with owner-only RLS.
- Existing ReguCalendar deadline, holiday, user, saved-calendar and personal-event tables are retained.
- Public dates are read from `calendar_public_events` and shown with their verification status. Source-found items are labelled as under review, not confirmed deadlines.
- Personal calendar events use the existing `user_calendar_events` table and its ownership policy.
- The browser uses only the Supabase publishable key in `fincraft-config.js`; no service-role key is exposed.
- Calculations run in the browser. This is an analytical workspace, not an audit, tax or investment-advice service.

## Deployment

The repository root is the static web root for the standalone Vercel project `fincrafthub`. No build command is required. Azure Static Web Apps is not part of the FincraftHub deployment path.

The specialist ReguCalendar app remains available at https://regucalendar.vercel.app/.


## Interface and motion

- The workspace uses a full-width responsive finance interface with light and dark themes.
- Tool and workbench identities use locally embedded Lucide SVG paths.
- Card and view transitions use Motion (`motion@12.23.24`) and respect the reduced-motion accessibility setting.
- Third-party licence notices are provided in `THIRD_PARTY_NOTICES.md` and `licenses/`.
