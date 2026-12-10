import { useState } from "react";
import { Link } from "react-router-dom";
import { Minus, Plus, Save, Trash2 } from "lucide-react";
import type { QuickRow } from "../pages/QuickEntryPage";
import type { SaleCatalogProduct, SaleCatalogVariant } from "../types";
import { Button } from "./ui/button";
import PageHeader from "./PageHeader";
import VariantPicker from "./VariantPicker";
import Dialog from "./Dialog";
import ConfirmDialog from "./ConfirmDialog";
import ErrorState from "./ErrorState";

import { MAX_STOCK_QUANTITY, stockEntryTotals, validStockQuantity } from "./stockEntryLogic";

type Totals = ReturnType<typeof stockEntryTotals>;
type Props = {
  rows: QuickRow[]; saved: boolean; busy: boolean; pending: boolean; error: string;
  resume: boolean; onResume: () => void; onDiscard: () => void;
  onChoose: (product: SaleCatalogProduct, variant: SaleCatalogVariant) => void;
  onRows: (rows: QuickRow[]) => void; onSave: () => void;
  result: Totals | null; onMore: () => void;
  choice: { product: SaleCatalogProduct; variant: SaleCatalogVariant } | null;
  onCloseChoice: () => void; quantity: string; onQuantity: (value: string) => void;
  cost: string; onCost: (value: string) => void; onAdd: () => void;
};

export default function StockEntryView(props: Props) {
  const [review, setReview] = useState(false);
  const [discardOpen, setDiscardOpen] = useState(false);
  const [editing, setEditing] = useState<QuickRow | null>(null);
  const [editQuantity, setEditQuantity] = useState("1");
  const totals = stockEntryTotals(props.rows);
  const adding = Number(props.quantity);
  const staged = props.rows.find(row => row.variant.variant_id === props.choice?.variant.variant_id)?.quantity ?? 0;
  const locked = props.busy || props.pending;
  return <div className="stock-entry-workspace">
    <PageHeader title="Quick Stock Entry" subtitle="Add daily stock by exact size. Your draft stays safe when you switch to Billing." actions={<Button asChild variant="secondary"><Link to="/sales">Go to Billing</Link></Button>} />
    <section className="mb-4 rounded-xl border border-teal-200 bg-teal-50 p-4 text-teal-950">
      <p className="font-bold">{props.saved ? "Draft saved automatically" : "Draft could not be saved — keep this page open"}</p>
      <p className="mt-1">Stock changes only after Save Stock. Repeated entries for the same size are combined.</p>
      <details className="mt-2"><summary className="cursor-pointer py-2 font-semibold">Receiving purchased goods or entering opening inventory?</summary><div className="flex flex-wrap gap-3 py-2"><Link className="min-h-11 underline" to="/purchases/quick">Quick Purchase — supplier and cost</Link><Link className="min-h-11 underline" to="/purchases">Formal Purchase — invoice</Link><Link className="min-h-11 underline" to="/stock/opening-import">Opening inventory</Link><Link className="min-h-11 underline" to="/stock/adjustment">Correct a counted quantity</Link><Link className="min-h-11 underline" to="/stock/scan">Advanced stock scanning</Link></div></details>
    </section>
    {props.error && <ErrorState message={props.error} />}
    {props.pending && <div role="alert" className="my-4 rounded-xl bg-amber-50 p-4 font-semibold">The last save is awaiting confirmation. Keep this entry unchanged and press Save Stock to check its result.</div>}
    {props.result && <section role="status" className="my-4 rounded-xl border border-emerald-300 bg-emerald-50 p-6"><h2 className="text-2xl font-bold">Stock added successfully</h2><p className="mt-2 text-lg">{props.result.products} products · {props.result.variants} sizes/colours · {props.result.pieces} pieces added</p><div className="mt-4 flex flex-wrap gap-3"><Button onClick={props.onMore}>Add More Stock</Button><Button asChild variant="secondary"><Link to="/stock">View Stock</Link></Button><Button asChild variant="secondary"><Link to="/sales">Go to Billing</Link></Button></div></section>}
    <div className="stock-entry-layout">
      <fieldset disabled={locked} className="min-w-0"><VariantPicker onSelect={props.onChoose} receiving /></fieldset>
      <section className="stock-entry-list ds-surface h-fit overflow-hidden">
        <header className="flex flex-wrap items-center justify-between gap-2 border-b p-4"><h2 className="text-xl font-bold">Stock to add</h2>{props.rows.length > 0 && <Button variant="ghost" disabled={locked} onClick={() => setDiscardOpen(true)}>Discard Draft</Button>}</header>
        <div className="stock-entry-rows">{props.rows.length ? props.rows.map(row => <article key={row.variant.variant_id} className="space-y-3 border-b p-4">
          <div><h3 className="text-lg font-bold">{row.product.name}</h3><p className="text-sm text-slate-600">{row.product.brand_name || "Unbranded"}</p><p className="mt-2 text-lg font-bold text-teal-900">Size {row.variant.size || "Standard"} · {row.variant.color || "No colour"}</p></div>
          <div className="grid grid-cols-3 gap-2 text-sm"><div>Current<strong className="block text-lg">{row.variant.available_stock}</strong></div><div>Adding<strong className="block text-lg text-teal-800">+{row.quantity}</strong></div><div>After saving<strong className="block text-lg">{row.variant.available_stock + row.quantity}</strong></div></div>
          <div className="flex flex-wrap gap-2"><Button variant="secondary" disabled={locked} onClick={() => { setEditing(row); setEditQuantity(String(row.quantity)); }}>Edit quantity</Button><Button variant="ghost" disabled={locked} onClick={() => props.onRows(props.rows.filter(item => item.variant.variant_id !== row.variant.variant_id))}><Trash2 size={18} /> Remove</Button></div>
        </article>) : <p className="p-6 text-slate-600">Scan a barcode, search for a product, or browse a category. Choose each size and the pieces you received.</p>}</div>
      </section>
    </div>
    <footer className="stock-entry-summary" data-testid="stock-entry-summary"><div><strong>{totals.products} products · {totals.variants} sizes/colours</strong><span className="block text-xl font-extrabold">{totals.pieces} pieces to add</span></div><Button className="min-h-12" disabled={props.busy || !props.saved || !props.rows.length} onClick={() => props.pending ? props.onSave() : setReview(true)}><Save size={20} />{props.busy ? "Saving…" : "Save Stock"}</Button></footer>
    <Dialog open={Boolean(props.choice)} title={props.choice?.product.name || "Add stock"} description={`${props.choice?.product.brand_name || "Unbranded"} · Size ${props.choice?.variant.size || "Standard"} · ${props.choice?.variant.color || "No colour"}`} onClose={props.onCloseChoice}>
      <div className="grid grid-cols-3 gap-3 rounded-xl bg-slate-50 p-4"><div>Current stock<strong className="block text-xl">{props.choice?.variant.available_stock ?? 0}</strong></div><div>In draft<strong className="block text-xl">{staged}</strong></div><div>After saving<strong className="block text-xl text-teal-900">{validStockQuantity(adding) ? (props.choice?.variant.available_stock ?? 0) + staged + adding : "—"}</strong></div></div><p className="mt-2 text-sm text-slate-600">After saving is a preview. Stock has not changed.</p>
      <label className="field-label mt-5">Quantity to add<div className="flex items-center gap-2"><Button variant="secondary" aria-label="Decrease quantity to add" disabled={adding <= 1} onClick={() => props.onQuantity(String(Math.max(1, adding - 1)))}><Minus size={20} /></Button><input autoFocus aria-label="Quantity to add" className="field-input min-w-0 text-center text-2xl" type="number" min="1" max={MAX_STOCK_QUANTITY - staged} step="1" value={props.quantity} onChange={event => props.onQuantity(event.target.value)} /><Button variant="secondary" aria-label="Increase quantity to add" disabled={adding + staged >= MAX_STOCK_QUANTITY} onClick={() => props.onQuantity(String(adding + 1))}><Plus size={20} /></Button></div></label>
      <details className="my-4"><summary className="cursor-pointer py-3 font-semibold">Stock cost (optional)</summary><label className="field-label">Cost per piece<input className="field-input" type="number" min="0" step="0.01" value={props.cost} onChange={event => props.onCost(event.target.value)} /></label></details>
      {!validStockQuantity(adding) || adding + staged > MAX_STOCK_QUANTITY ? <p role="alert">Enter 1 to {MAX_STOCK_QUANTITY - staged} whole pieces.</p> : null}
      <Button className="mt-3 w-full" disabled={locked || !validStockQuantity(adding) || adding + staged > MAX_STOCK_QUANTITY} onClick={props.onAdd}>Add to draft</Button>
    </Dialog>
    <Dialog open={Boolean(editing)} title="Edit quantity being added" description={`${editing?.product.name} · Size ${editing?.variant.size || "Standard"} · ${editing?.variant.color || "No colour"}`} onClose={() => setEditing(null)}><label className="field-label">Pieces to add<input aria-label="Edit pieces to add" className="field-input text-xl" type="number" min="1" max={MAX_STOCK_QUANTITY} value={editQuantity} onChange={event => setEditQuantity(event.target.value)} /></label><Button className="mt-4" disabled={locked || !validStockQuantity(Number(editQuantity))} onClick={() => { props.onRows(props.rows.map(row => row.variant.variant_id === editing?.variant.variant_id ? { ...row, quantity: Number(editQuantity) } : row)); setEditing(null); }}>Update draft</Button></Dialog>
    <Dialog open={props.resume} title="Unfinished stock entry" description={`${totals.products} products · ${totals.variants} sizes/colours · ${totals.pieces} pieces saved`} onClose={props.onResume}><div className="flex flex-wrap gap-3"><Button onClick={props.onResume}>Continue Stock Entry</Button><Button variant="secondary" disabled={props.pending} onClick={() => setDiscardOpen(true)}>Discard Draft</Button></div></Dialog>
    <ConfirmDialog open={discardOpen} title="Discard this draft?" description="Remove the staged quantities. Confirmed inventory will stay the same." confirmLabel="Discard Draft" onCancel={() => setDiscardOpen(false)} onConfirm={() => { props.onDiscard(); setDiscardOpen(false); }} />
    <ConfirmDialog open={review} title="Review stock addition" description={`${totals.products} products · ${totals.variants} exact sizes/colours · ${totals.pieces} pieces. These quantities will be added to your inventory. Check the stock list before saving.`} confirmLabel="Save Stock" loading={props.busy} onCancel={() => setReview(false)} onConfirm={() => { setReview(false); props.onSave(); }} />
  </div>;
}
