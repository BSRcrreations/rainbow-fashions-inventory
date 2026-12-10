import { useState } from "react";
import type { SaleCatalogProduct, SaleCatalogVariant } from "../types";
import type { QuickRow } from "../pages/QuickEntryPage";
import { Button } from "./ui/button";
import { purchaseTotal, validPurchaseMoney } from "./quickPurchaseLogic";
import { validStockQuantity } from "./stockEntryLogic";
import { money } from "../utils/format";

type Entry = { selected: boolean; quantity: string; cost: string };
export default function MultiSizePurchase({ product, initial, initialCost, busy, onAdd }: { product: SaleCatalogProduct; initial: SaleCatalogVariant; initialCost: string; busy: boolean; onAdd: (rows: QuickRow[]) => void }) {
  const [entries, setEntries] = useState<Record<string, Entry>>(() => Object.fromEntries(product.variants.filter(variant => variant.is_active).map(variant => [variant.variant_id, { selected: variant.variant_id === initial.variant_id, quantity: "1", cost: variant.variant_id === initial.variant_id ? initialCost : "" }])));
  const [commonCost, setCommonCost] = useState(initialCost);
  const variants = product.variants.filter(variant => variant.is_active);
  const selected = variants.filter(variant => entries[variant.variant_id]?.selected);
  const valid = selected.length > 0 && selected.every(variant => validStockQuantity(Number(entries[variant.variant_id].quantity)) && validPurchaseMoney(entries[variant.variant_id].cost));
  const rows = selected.map(variant => ({ product, variant, quantity: Number(entries[variant.variant_id].quantity), cost: entries[variant.variant_id].cost, price: variant.selling_price }));
  function update(id: string, patch: Partial<Entry>) { setEntries(current => ({ ...current, [id]: { ...current[id], ...patch } })); }
  return <fieldset disabled={busy} className="space-y-4">
    <p>Select only the sizes and colours received. Each size keeps its own quantity and cost.</p>
    <label className="field-label">Common cost per piece<input className="field-input" type="number" min="0" step="0.01" value={commonCost} onChange={event => setCommonCost(event.target.value)} /></label>
    <Button variant="secondary" disabled={!selected.length || !validPurchaseMoney(commonCost)} onClick={() => setEntries(current => Object.fromEntries(Object.entries(current).map(([id, entry]) => [id, entry.selected ? { ...entry, cost: commonCost } : entry])))}>Apply cost to selected sizes</Button>
    <div className="space-y-3">{variants.map(variant => {
      const entry = entries[variant.variant_id];
      const label = `${variant.size || "Standard"} / ${variant.color || "No colour"}`;
      return <section key={variant.variant_id} className={`rounded-xl border p-4 ${entry.selected ? "border-teal-400 bg-teal-50" : "bg-white"}`}>
        <label className="flex min-h-12 items-center gap-3 text-lg font-bold"><input className="h-6 w-6" type="checkbox" aria-label={`Receive ${label}`} checked={entry.selected} onChange={event => update(variant.variant_id, { selected: event.target.checked })} />{label}</label>
        {entry.selected && <div className="grid gap-3 sm:grid-cols-2"><label className="field-label">Pieces<div className="flex gap-2"><Button variant="secondary" aria-label={`Decrease ${label}`} disabled={Number(entry.quantity) <= 1} onClick={() => update(variant.variant_id, { quantity: String(Math.max(1, Number(entry.quantity) - 1)) })}>−</Button><input aria-label={`Pieces ${label}`} className="field-input min-w-0 text-center text-lg" type="number" min="1" max="100000" step="1" value={entry.quantity} onChange={event => update(variant.variant_id, { quantity: event.target.value })} /><Button variant="secondary" aria-label={`Increase ${label}`} disabled={Number(entry.quantity) >= 100000} onClick={() => update(variant.variant_id, { quantity: String(Number(entry.quantity) + 1) })}>+</Button></div></label><label className="field-label">Unit cost<input aria-label={`Unit cost ${label}`} className="field-input text-lg" type="number" min="0" step="0.01" value={entry.cost} onChange={event => update(variant.variant_id, { cost: event.target.value })} /></label></div>}
      </section>;
    })}</div>
    <p className="text-lg font-bold">{selected.length} exact sizes/colours{valid ? ` · ${rows.reduce((sum, row) => sum + row.quantity, 0)} pieces · ${money(purchaseTotal(rows))}` : " · Enter quantities and costs"}</p>
    <Button className="w-full" disabled={!valid} onClick={() => onAdd(rows)}>Add selected sizes</Button>
  </fieldset>;
}
