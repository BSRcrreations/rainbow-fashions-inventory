import type { QuickRow } from "../pages/QuickEntryPage";

export const MAX_STOCK_QUANTITY = 100000;
export function validStockQuantity(value: number) {
  return Number.isInteger(value) && value >= 1 && value <= MAX_STOCK_QUANTITY;
}
export function stockEntryTotals(rows: QuickRow[]) {
  return {
    products: new Set(rows.map(row => row.product.product_id)).size,
    variants: rows.length,
    pieces: rows.reduce((sum, row) => sum + row.quantity, 0),
  };
}
