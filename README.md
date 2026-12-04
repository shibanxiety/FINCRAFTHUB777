# FincraftHub — Finance Workspace

FincraftHub is the parent finance platform for accounting, costing, FP&A, financial modelling, valuation, data analysis and compliance workflows.

## Platform architecture

- **Hosting:** independent Vercel project named `fincrafthub`; FincraftHub does not depend on Azure Static Web Apps.
- **Identity and database:** reuses the existing ReguCalendar Supabase project so existing Auth identities and calendar records remain in place.
- **Finance modules:** browser-side calculations with account-scoped saved calculation snapshots in Supabase.
- **ReguCalendar:** a compliance calendar module inside the FincraftHub workspace, backed by the existing published calendar feed and private user-calendar events. The full specialist ReguCalendar application remains available at https://regucalendar.vercel.app/.

## Current finance tools

- Break-even analysis, contribution and margin of safety
- DCF valuation using FCFF, WACC, terminal growth, enterprise value and equity value
- Financial ratio analyser
- Cost sheet builder
- Budget versus actual and favourable/adverse variance analysis
- NPV, IRR and simple payback
- Straight-line and written-down-value depreciation schedules
- Loan EMI calculator
- Material price, usage and cost variances
- Five-year driver-based revenue and EBITDA forecast
- WACC and CAPM
- Chart Studio with bar, line and area charts plus SVG and CSV export

## Data and security

- Supabase Auth is the shared identity provider.
- `fch_saved_calculations` stores each user's saved finance work; row-level security restricts records to the owning active account.
- `fch_workspace_preferences` stores user-specific interface preferences with owner-only row-level security.
- Existing ReguCalendar deadline, holiday, user, saved-calendar and personal-event tables are retained.
- Public calendar dates are read from the existing `calendar_public_events` view and rendered with their verification status. Source-found items are labelled as under review, not confirmed deadlines.
- Personal calendar events use the existing `user_calendar_events` table and its ownership policy.
- The browser uses only the Supabase publishable key in `fincraft-config.js`; no service-role key is exposed.
- Calculations execute in the browser. This is an analytical workspace, not an audit, tax or investment-advice service.

## Deployment

Connect this repository to the standalone Vercel project named `fincrafthub`. The repository root is the static web root; no build command is required. Azure Static Web Apps is not part of the FincraftHub deployment path.

The full ReguCalendar app remains at https://regucalendar.vercel.app/ while the integrated calendar runs inside FincraftHub.
