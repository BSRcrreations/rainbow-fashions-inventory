import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import StockEntryView from "./StockEntryView";
import { stockEntryTotals, validStockQuantity } from "./stockEntryLogic";
import VariantPicker from "./VariantPicker";
import type { QuickRow } from "../pages/QuickEntryPage";

const rows = [
  { product: { product_id: "one" }, variant: { variant_id: "small" }, quantity: 3 },
  { product: { product_id: "one" }, variant: { variant_id: "large" }, quantity: 7 },
  { product: { product_id: "two" }, variant: { variant_id: "other" }, quantity: 2 },
] as QuickRow[];

describe("stock receiving", () => {
  it("counts distinct products separately from exact variants", () => {
    expect(stockEntryTotals(rows)).toEqual({ products: 2, variants: 3, pieces: 12 });
  });
  it("allows supported whole quantities only", () => {
    for (const value of [0, -1, 1.5, NaN, Infinity, 100001]) expect(validStockQuantity(value)).toBe(false);
    expect(validStockQuantity(1)).toBe(true);
    expect(validStockQuantity(100000)).toBe(true);
  });
  it("keeps recovery and the save summary accessible while preventing empty submission", () => {
    const noop = () => {};
    const markup = renderToStaticMarkup(<MemoryRouter><QueryClientProvider client={new QueryClient()}><StockEntryView rows={[]} saved busy={false} pending={false} error="" resume={false} onResume={noop} onDiscard={noop} onChoose={noop} onRows={noop} onSave={noop} result={null} onMore={noop} choice={null} onCloseChoice={noop} quantity="1" onQuantity={noop} cost="" onCost={noop} onAdd={noop} /></QueryClientProvider></MemoryRouter>);
    expect(markup).toContain('data-testid="stock-entry-summary"');
    expect(markup).toContain('Stock changes only after Save Stock');
    expect(markup).toContain('Go to Billing');
    expect(markup).toMatch(/disabled=""[^>]*><svg[^]*Save Stock/);
  });
});


it("receives active zero-stock sizes while keeping inactive sizes disabled", () => {
  const client = new QueryClient();
  client.setQueryData(["category-hierarchy"], []);
  client.setQueryData(["pos-variant-catalog", "", "", 1], {
    items: [{ product_id: "one", name: "Demo", variants: [
      { variant_id: "empty", size: "XL", color: "Black", is_active: true, available_stock: 0, selling_price: "20" },
      { variant_id: "inactive", size: "L", color: "Black", is_active: false, available_stock: 4, selling_price: "20" },
    ] }], total: 1,
  });
  const markup = renderToStaticMarkup(<QueryClientProvider client={client}><VariantPicker receiving onSelect={() => {}} /></QueryClientProvider>);
  const buttons = markup.match(/<button[^]*?<\/button>/g) ?? [];
  expect(buttons.find(button => button.includes("XL · Black"))).not.toContain('disabled=""');
  expect(buttons.find(button => button.includes("L · Black") && !button.includes("XL · Black"))).toContain('disabled=""');
});
