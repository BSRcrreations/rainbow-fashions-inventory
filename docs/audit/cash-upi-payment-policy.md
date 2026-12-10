# Cash and UPI payment audit

Base: `014622f33aedbe2cbe03c5449bda39486fe7e244`.

| Surface | Decision |
|---|---|
| New Sale / POS checkout | Cash and UPI only. Restored retired-method drafts require explicit selection. Cash received/change and confirmation retained. |
| Dashboard | Cash, UPI and total collection tiles. Retired tender and unpaid credit amounts remain in historical summary. |
| Quick Purchase | Cash/UPI controls; amount paid remains independent of total, so supplier payables remain accurate. |
| Formal purchase review | Cash/UPI choices, original historical method labelled. New paid confirmations require a routine method. Unpaid legacy CREDIT invoices remain unpaid. |
| Customer collections / supplier payments | Cash/UPI controls and API checks. Original balances, ledger rows and outstanding invoices retained. |
| Expenses | New Cash/UPI payments only. Historical method retained on existing correction unless explicitly changed. |
| Returns / exchanges | Cash/UPI choices. Original retired tender available only to owner/manager, with matching server authorization. Original method is not silently replaced. |
| Day Closing | Cash/UPI primary tiles. Retired modes retained in historical summary and saved closing history. Physical cash calculation and store timezone unchanged. |
| Sale edits | Original retired method retained, explicit changes limited to Cash/UPI by API. |
| Sales history / filters | All historical methods remain searchable and visible. |
| Reports / daily summaries / exports | Existing accounting totals and legacy labels retained. |
| Receipts / reprints | Original recorded method retained; printing creates no payment. |
| Settings / audit logs | No routine payment creation; original evidence retained. |
| Stock, products, categories, brands, opening inventory, integrity, users, security, backups, printers, login | Audited for payment entry; no routine payment controls to remove. |
| Phone / tablet | Same web components at all requested viewports. |

HTTP boundaries enforce routine payment policy while existing financial services continue to support historical records and correction contracts. No enum, schema column, migration or historical data rewrite is involved. Selecting UPI still requires existing explicit transaction confirmation. New purchase settlement amount is validated separately from tender, including partial/unpaid invoices. A retired refund can retain only the original method, under owner/manager authorization. Changing to another retired tender is rejected.
