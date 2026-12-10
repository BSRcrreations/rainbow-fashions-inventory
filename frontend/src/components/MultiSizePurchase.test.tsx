// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, render, screen, fireEvent } from "@testing-library/react";
import MultiSizePurchase from "./MultiSizePurchase";
import type { SaleCatalogProduct } from "../types";
afterEach(cleanup);
it("applies cost only to selected exact sizes and preserves individual costs", () => {
  const variants = ["M", "L", "XL"].map(size => ({ variant_id: size, product_id: "one", sku: size, barcode: size, classification_review_required: false, size, color: "Black", is_active: true, available_stock: 0, selling_price: "99" }));
  const product = { product_id: "one", name: "Demo", variants } as SaleCatalogProduct;
  const add = vi.fn();
  render(<MultiSizePurchase product={product} initial={variants[0]} initialCost="10" busy={false} onAdd={add} />);
  fireEvent.click(screen.getByLabelText("Receive L / Black"));
  fireEvent.change(screen.getByLabelText("Common cost per piece"), { target: { value: "12.25" } });
  fireEvent.click(screen.getByRole("button", { name: "Apply cost to selected sizes" }));
  fireEvent.click(screen.getByRole("button", { name: "Increase M / Black" }));
  expect((screen.getByLabelText("Pieces M / Black") as HTMLInputElement).value).toBe("2");
  fireEvent.click(screen.getByRole("button", { name: "Decrease M / Black" }));
  fireEvent.change(screen.getByLabelText("Pieces M / Black"), { target: { value: "5" } });
  fireEvent.change(screen.getByLabelText("Pieces L / Black"), { target: { value: "8" } });
  fireEvent.change(screen.getByLabelText("Unit cost L / Black"), { target: { value: "15.10" } });
  fireEvent.click(screen.getByRole("button", { name: "Add selected sizes" }));
  expect(add.mock.calls[0][0].map((row: { variant: { variant_id: string }; quantity: number; cost: string }) => [row.variant.variant_id, row.quantity, row.cost])).toEqual([["M", 5, "12.25"], ["L", 8, "15.10"]]);
  expect(screen.queryByLabelText("Unit cost XL / Black")).toBeNull();
});
