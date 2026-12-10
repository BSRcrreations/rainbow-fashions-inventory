// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import QuickEntryPage from "./QuickEntryPage";
import { api } from "../api/client";

vi.mock("../hooks/useAuth", () => ({ useAuth: () => ({ user: { id: "purchase-user", store_id: "purchase-shop" } }) }));
vi.mock("../hooks/useDraftAttachment", () => ({ useDraftAttachment: () => ({ file: null, busy: false, error: "", select: vi.fn() }) }));
vi.mock("../api/client", () => ({ api: { get: vi.fn(), post: vi.fn(), put: vi.fn() } }));
vi.mock("../components/VariantPicker", () => ({ default: ({ onSelect }: { onSelect: (product: unknown, variant: unknown) => void }) => <button onClick={() => onSelect({ product_id: "p1", name: "Demo Leggings", variants: [] }, { variant_id: "m", size: "M", color: "Black", selling_price: "20" })}>Choose M</button> }));
afterEach(() => { cleanup(); localStorage.clear(); vi.clearAllMocks(); });
function renderPurchase() {
  return render(<MemoryRouter><QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><QuickEntryPage purchase /></QueryClientProvider></MemoryRouter>);
}
it("does not overwrite typed purchase cost when the previous-cost lookup finishes late", async () => {
  let resolveDetail!: (value: unknown) => void;
  vi.mocked(api.get).mockImplementation(path => path === "/products/p1" ? new Promise(resolve => { resolveDetail = resolve; }) : Promise.resolve([]));
  renderPurchase();
  const actions = userEvent.setup();
  await actions.click(screen.getByRole("button", { name: "Choose M" }));
  fireEvent.change(screen.getByLabelText("Purchase cost per piece", { exact: false }), { target: { value: "12.25" } });
  resolveDetail({ variants: [{ id: "m", last_purchase_cost: "99" }] });
  await waitFor(() => expect((screen.getByLabelText("Purchase cost per piece", { exact: false }) as HTMLInputElement).value).toBe("12.25"));
});
it("prevents repeated scans with a new cost from silently repricing staged quantities", async () => {
  vi.mocked(api.get).mockImplementation(path => Promise.resolve(path === "/products/p1" ? { variants: [{ id: "m", last_purchase_cost: "10" }] } : path === "/purchases/draft" ? { id: "draft", status: "DRAFT", version: 1 } : []));
  vi.mocked(api.post).mockResolvedValue({ id: "draft", status: "DRAFT", version: 1 });
  vi.mocked(api.put).mockResolvedValue({ id: "draft", status: "DRAFT", version: 2 });
  renderPurchase();
  const actions = userEvent.setup();
  await actions.click(screen.getByRole("button", { name: "Choose M" }));
  await screen.findByDisplayValue("10");
  await actions.click(screen.getByRole("button", { name: "Add to purchase" }));
  await waitFor(() => expect((screen.getByRole("button", { name: "Choose M" }) as HTMLButtonElement).disabled).toBe(false));
  await actions.click(screen.getByRole("button", { name: "Choose M" }));
  const cost = screen.getByLabelText("Purchase cost per piece", { exact: false });
  fireEvent.change(cost, { target: { value: "11" } });
  await actions.click(screen.getByRole("button", { name: "Add to purchase" }));
  expect(screen.getAllByText(/already in your purchase at a different cost/).length).toBeGreaterThan(0);
  expect(api.put).toHaveBeenCalledTimes(1);
});
