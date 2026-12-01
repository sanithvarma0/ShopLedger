# AGENTS.md

## Stack
- Node.js CommonJS application using Express and body-parser.
- Browser interface is served from `public/` and uses HTML, JavaScript, and CSS.
- Application data is stored in `data/db.json` through `lib/store.js`.

## Module map
- `routes/customers.js` — customer listing and settlement endpoints.
- `routes/orders.js` — order listing, placement, lookup, and cancellation endpoints.
- `routes/products.js` — product and active coupon endpoints.
- `routes/reports.js` — dashboard, GST reconciliation, pricing preview, and admin export endpoints.
- `lib/coupons.js` — coupon normalization, validation, discount calculation, and listing.
- `lib/dates.js` — current date, date-key normalization, and fiscal-year helpers.
- `lib/inventory.js` — product lookup, sellable stock, stock checks, reservation, release, and summary.
- `lib/invoice.js` — invoice calculations and HTML rendering.
- `lib/ledger.js` — customer credit balances, Khata debits, reversals, and settlements.
- `lib/orders.js` — order creation, lookup, cancellation, and listing.
- `lib/pricing.js` — subtotal, discount, and order total calculations.
- `lib/reports.js` — dashboard summaries and GST reconciliation.
- `lib/store.js` — JSON database read, write, structure initialization, and audit logging.
- `lib/tax.js` — HSN tax rates and CGST/SGST splitting.

## Commands
- Start the app: `npm start`
- Run tests: `node --test`

## Rules
1. Write characterization tests before changing behaviour.
2. Change only the module(s) the ticket is about.
3. Tests never read or write `data/db.json`; they use in-memory data.
4. Add no dependencies.
5. Make the smallest fix that works.

## Current ticket
Cannot sell the last sellable unit in stock, and cancelling an order never restores stock. Allowed files: `lib/inventory.js`, and `lib/orders.js` (`cancel` function only).
