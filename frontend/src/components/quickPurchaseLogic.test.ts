import { expect, it } from "vitest";
import { purchaseTotal, validPurchaseMoney } from "./quickPurchaseLogic";
import type { QuickRow } from "../pages/QuickEntryPage";

it("calculates purchase value in exact cents across quantities", () => {
  expect(purchaseTotal([{ quantity: 3, cost: "0.10" }, { quantity: 2, cost: "0.20" }] as QuickRow[])).toBe("0.70");
  expect(purchaseTotal([])).toBe("0.00");
});
it("accepts zero cost explicitly and rejects invalid precision and negatives", () => {
  expect(validPurchaseMoney("0")).toBe(true);
  expect(validPurchaseMoney("250.25")).toBe(true);
  for (const value of ["", "-1", "NaN", "1.001", "Infinity", "1e3"]) expect(validPurchaseMoney(value)).toBe(false);
});

it("uses store-local dates at the midnight boundary", async () => {
  const { purchaseBusinessDate } = await import("./quickPurchaseLogic");
  const moment = new Date("2026-12-10T18:40:00Z");
  expect(purchaseBusinessDate("Asia/Kolkata", moment)).toBe("2026-12-11");
  expect(purchaseBusinessDate("UTC", moment)).toBe("2026-12-10");
});

it("keeps settlement state separate from tender", async () => {
  const { purchaseSettlement } = await import("./quickPurchaseLogic");
  expect(purchaseSettlement("100", "0")).toBe("Unpaid");
  expect(purchaseSettlement("100", "25")).toBe("Partially paid");
  expect(purchaseSettlement("100", "100")).toBe("Fully paid");
});
