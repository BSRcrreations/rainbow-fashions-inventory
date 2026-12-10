import type { QuickRow } from "../pages/QuickEntryPage";

export function validPurchaseMoney(value: string) {
  return /^\d+(\.\d{1,2})?$/.test(value) && Number.isFinite(Number(value)) && Number(value) <= 9999999999.99;
}

export function purchaseTotal(rows: QuickRow[]) {
  const cents = rows.reduce((sum, row) => {
    const [whole, fraction = ""] = row.cost.split(".");
    return sum + (BigInt(whole || "0") * 100n + BigInt(fraction.padEnd(2, "0").slice(0, 2))) * BigInt(row.quantity);
  }, 0n);
  return `${cents / 100n}.${String(cents % 100n).padStart(2, "0")}`;
}
