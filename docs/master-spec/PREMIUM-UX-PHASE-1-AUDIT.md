# Rainbow Fashions Premium UX Phase 1 Audit

Baseline: `c916f0c92d63a7ff1a194e0fa6e519c3034093cd`

This audit covers every routed screen in the frontend. Classification describes the Phase 1 decision: **KEEP** for an already clear workflow, **IMPROVE** for focused design-system and copy changes, **SIMPLIFY** where progressive disclosure or clearer summaries reduce operator load, and **REDESIGN** for a materially new page hierarchy. Transaction, barcode, exact-variant, stock, purchase, return, opening-stock, and reconciliation behavior remains unchanged.

| Route / screen | Phase 1 classification | Decision and result |
|---|---|---|
| `/login` Login | KEEP | Focused authentication screen already uses clear labels, error feedback and touch-sized controls. |
| `/` Dashboard | REDESIGN | Reordered for daily retail work: sales, bills, items, expenses, payment collection, credit, stock/account alerts and recent activity. |
| `/sales` New Sale | IMPROVE | Retained category-first catalog, barcode/search, exact size chips, cart and completion flow; strengthened touch targets, visible item context, payment tiles, cash received and balance-to-return. |
| `/sales/history` Sales History | IMPROVE | Preserved fast filters, invoice status, exports and direct New Sale action; global responsive table rules improve small screens. |
| `/sales/:saleId/edit` Edit Sale | KEEP | Existing guarded edit flow clearly distinguishes the original bill, changes and confirmation. |
| `/sales/returns` Returns / Exchanges | IMPROVE | Retained guided bill → item → quantity → restock condition → refund/replacement flow with prominent size and confirmation. |
| `/day-closing` Day Closing | KEEP | Existing summary and confirmation flow is appropriately task focused. |
| `/stock` Inventory | IMPROVE | Preserved size/colour/barcode/SKU detail, filters, export and reset protection; responsive tables now become readable mobile cards where labels are available. |
| `/stock/quick` Quick Stock | SIMPLIFY | Kept product/size/quantity as the primary path, clarified automatic draft safety and confirmation boundary, and surfaced pieces/value before Save Stock. |
| `/stock/scan` Scan & Add Stock | KEEP | Existing exact-variant scanning, pack conversion review, sound feedback, session recovery and audited confirmation already meet the operational requirement. |
| `/stock/adjustment` Stock Adjustment | SIMPLIFY | Clarified the correction purpose and made current stock, difference and resulting actual stock the dominant review information before confirmation. |
| `/stock/opening-import` Opening Stock Import | REDESIGN | Added six-step progress, safer upload/review language, summary totals, visible warnings/errors, exact variant table, explicit confirmation boundary, success and reversal/audit guidance. |
| `/stock/integrity` Inventory Integrity | REDESIGN | Defaults to needs-attention items, explains expected/current/difference in plain language, separates healthy status, and moves technical detail behind disclosure. |
| `/purchases/quick` Quick Purchase | SIMPLIFY | Preserved fast row entry and durable draft, grouped optional invoice/payment/photo details, and made product/piece/value totals and final confirmation prominent. |
| `/purchases` Formal Purchase | IMPROVE | Existing supplier/invoice/items/payment/attachment structure, totals, validation and draft/confirm states remain; design-system controls and navigation improve consistency. |
| `/purchases/:purchaseId` Purchase Detail | KEEP | Existing view/edit/confirm lifecycle provides clear status, quantities, costs and audit-sensitive actions. |
| `/purchases/returns` Purchase Returns | KEEP | Existing original-purchase lookup, exact item/size, returnable quantity, supplier credit and confirmation are concise and safe. |
| `/products` Products | IMPROVE | Preserved category/brand/search filters and variant context; shared spacing, controls and mobile table treatment improve readability without changing catalogue logic. |
| `/categories`, `/categories-brands` Categories & Brands | KEEP | Compact maintenance screen is suitable for occasional administrative use. |
| `/customers` Customers | IMPROVE | Preserved profile, credit balance, collections and history; shared form/control hierarchy and navigation make customer work easier to scan. |
| `/suppliers` Suppliers | IMPROVE | Preserved vendor, payable and payment workflows; shared form/control hierarchy and navigation make supplier work easier to scan. |
| `/expenses` Expenses | IMPROVE | Existing short entry form and history are clear; design-system controls and dashboard visibility improve the workflow. |
| `/reports` Reports | KEEP | Existing report selection, date filters, totals and exports are appropriately separated from daily workflows. |
| `/users` Users & Roles | KEEP | Existing create/change-access separation, plain roles and protected actions are clear. |
| `/store-settings` Store Settings | KEEP | Existing single-purpose form and permission state are clear. |
| `/printer-settings` Printer Settings | KEEP | Existing receipt/barcode printer separation and test controls remain direct. |
| `/backup-status` Backup Status | IMPROVE | Preserved restore-proof and posting eligibility; status is now reachable in the Administration group and dashboard health summary. |
| `/audit-log` Audit Log | KEEP | Read-only history, filters, plain summaries and optional technical details already fit the task. |
| `/settings/security` Security | KEEP | Existing separate protected controls and backup-health context remain suitable for owner-only work. |
| Unknown route | KEEP | Continues to redirect safely to the dashboard. |

## Shared design-system decisions

- Teal is the primary action and selected-state colour; emerald means healthy/success, amber means attention, and rose means destructive/error.
- Controls use a minimum 44px touch target. Surfaces use consistent rounded corners, borders, spacing and elevation.
- `PageHeader`, shared buttons, workflow steps, summary tiles, status panels, loading/error/empty patterns, and responsive tables provide one visual language.
- Navigation follows retail work: Dashboard, Billing, Inventory, Products, Purchases, Customers, Expenses, Reports and Administration. Groups remember their expanded state and the current route stays visible.
- Advanced and technical content uses disclosure controls where it is secondary to the operator’s immediate decision.
- Wide layouts are capped and horizontal page overflow is prevented; small screens use drawers, wrapping actions, grid collapse and card-like rows.

## Safety boundary

This phase adds no migration, API contract, stock formula, barcode-resolution, purchase-posting, sale-posting, return, opening-stock or reconciliation change. Cash received and balance-to-return are checkout assistance only; the recorded tender remains the existing payment mode and bill total.
