import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Minus, Plus, Trash2 } from "lucide-react";
import type { Purchase, SaleCatalogProduct, SaleCatalogVariant } from "../types";
import type { QuickDraft, QuickRow } from "../pages/QuickEntryPage";
import { money } from "../utils/format";
import { subtractMoney } from "../utils/purchaseDiscount";
import { stockEntryTotals, validStockQuantity } from "./stockEntryLogic";
import { purchaseTotal, validPurchaseMoney } from "./quickPurchaseLogic";
import { Button } from "./ui/button";
import PaymentChoices from "./PaymentChoices";
import PageHeader from "./PageHeader";
import VariantPicker from "./VariantPicker";
import ErrorState from "./ErrorState";
import Dialog from "./Dialog";
import ConfirmDialog from "./ConfirmDialog";

type Props = {
  draft: QuickDraft; saved: boolean; busy: boolean; error: string;
  suppliers: Array<{ id: string; name: string }>; suppliersError: boolean;
  update: (patch: Partial<QuickDraft>) => void;
  choose: (product: SaleCatalogProduct, variant: SaleCatalogVariant) => void;
  choice: { product: SaleCatalogProduct; variant: SaleCatalogVariant } | null;
  closeChoice: () => void; quantity: string; setQuantity: (value: string) => void;
  cost: string; setCost: (value: string) => void; price: string; setPrice: (value: string) => void;
  add: () => void; save: () => void;
  resume: boolean; continueDraft: () => void; discard: () => void;
  result: Purchase | null; more: () => void;
  photo: File | null; photoBusy: boolean; photoName?: string; selectPhoto: (file: File | null) => void;
};

export default function QuickPurchaseView(props: Props) {
  const successHeading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (props.result) {
      successHeading.current?.scrollIntoView({ block: "start" });
      successHeading.current?.focus({ preventScroll: true });
    }
  }, [props.result]);
  const [review, setReview] = useState(false);
  const [discardOpen, setDiscardOpen] = useState(false);
  const [editing, setEditing] = useState<QuickRow | null>(null);
  const [editQuantity, setEditQuantity] = useState("1");
  const [editCost, setEditCost] = useState("0");
  const totals = stockEntryTotals(props.draft.rows);
  const total = purchaseTotal(props.draft.rows);
  const paid = props.draft.paid || "0";
  const balance = subtractMoney(total, paid);
  const locked = props.busy || Boolean(props.draft.confirming);
  const paymentValid = ["CASH", "UPI"].includes(props.draft.payment) && validPurchaseMoney(paid) && Number(balance) >= 0;
  const itemValid = validStockQuantity(Number(props.quantity)) && validPurchaseMoney(props.cost) && validPurchaseMoney(props.price);
  const supplierName = props.suppliers.find(supplier => supplier.id === props.draft.supplierId)?.name || props.draft.supplierName || "Local Wholesale";
  return <div className="stock-entry-workspace">
    <PageHeader title="Quick Purchase" subtitle="Receive purchased goods by size. Supplier balances and stock update only after confirmation." actions={<Button asChild variant="secondary"><Link to="/purchases">Purchase history</Link></Button>} />
    <p role="status" className={`mb-4 rounded-xl border p-4 font-semibold ${props.saved ? "border-teal-200 bg-teal-50 text-teal-950" : "border-red-300 bg-red-50 text-red-900"}`}>
      {props.saved ? props.result ? "Purchase saved. Ready for your next purchase." : "Draft saved automatically. Stock has not changed." : "Draft could not be saved. Keep this page open."}
    </p>
    {props.error && <ErrorState message={props.error} />}
    {props.draft.confirming && <p role="alert" className="my-4 rounded-xl bg-amber-50 p-4">The last confirmation is awaiting a result. Keep this purchase unchanged and press Confirm Purchase to check it.</p>}
    {props.result && <section role="status" className="my-4 rounded-xl border border-emerald-300 bg-emerald-50 p-6">
      <h2 ref={successHeading} tabIndex={-1} className="scroll-mt-24 text-2xl font-bold">Purchase confirmed</h2>
      <p className="mt-2 text-lg">{props.result.supplier_name} · {props.result.total_quantity} pieces received</p>
      <p className="mt-2 text-xl font-bold">Total {money(props.result.total_amount)} · Paid {money(props.result.amount_paid)} · Balance {money(props.result.balance_due)}</p>
      <div className="mt-4 flex flex-wrap gap-3"><Button onClick={props.more}>New Purchase</Button><Button asChild variant="secondary"><Link to={`/purchases/${props.result.id}`}>View Purchase</Link></Button><Button asChild variant="secondary"><Link to="/stock">View Stock</Link></Button></div>
    </section>}
    <fieldset disabled={locked} className="mb-5 ds-surface grid min-w-0 gap-4 p-5 sm:grid-cols-2">
      <label className="field-label">Supplier<select aria-label="Supplier" className="field-input" value={props.draft.supplierId} onChange={event => props.update({ supplierId: event.target.value })}><option value="">Local Wholesale / no saved supplier</option>{props.suppliers.map(supplier => <option key={supplier.id} value={supplier.id}>{supplier.name}</option>)}</select></label>
      <label className="field-label">Purchase date<input className="field-input" type="date" value={props.draft.date} onChange={event => props.update({ date: event.target.value })} /></label>
      {props.suppliersError && <p className="sm:col-span-2 text-amber-900">Supplier list could not be loaded. Reconnect before selecting a saved supplier.</p>}
      {!props.draft.supplierId && <p className="sm:col-span-2 text-sm text-slate-600">Select a saved supplier to track the outstanding balance in their account.</p>}
      <details className="sm:col-span-2"><summary className="cursor-pointer py-3 font-semibold">Invoice, photo and notes (optional)</summary>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <label className="field-label">Invoice number<input className="field-input" value={props.draft.invoice} onChange={event => props.update({ invoice: event.target.value })} /></label>
          <label className="field-label">Invoice photo or PDF<input type="file" accept="image/*,application/pdf" capture="environment" disabled={props.photoBusy} onChange={event => props.selectPhoto(event.target.files?.[0] ?? null)} /><span className="text-sm font-normal">{props.photo?.name || props.photoName || "No attachment"}</span></label>
          <label className="field-label sm:col-span-2">Notes<textarea className="field-input min-h-20 py-2" value={props.draft.notes} onChange={event => props.update({ notes: event.target.value })} /></label>
        </div>
      </details>
    </fieldset>
    <div className="stock-entry-layout">
      <fieldset disabled={locked} className="min-w-0"><VariantPicker receiving onSelect={props.choose} /></fieldset>
      <section className="stock-entry-list ds-surface h-fit overflow-hidden">
        <header className="flex flex-wrap items-center justify-between gap-2 border-b p-4"><h2 className="text-xl font-bold">Your purchase</h2>{props.draft.rows.length > 0 && <Button variant="ghost" disabled={locked} onClick={() => setDiscardOpen(true)}>Discard Draft</Button>}</header>
        <div className="stock-entry-rows">{props.draft.rows.map(row => <article key={row.variant.variant_id} className="space-y-3 border-b p-4">
          <div><h3 className="text-lg font-bold">{row.product.name}</h3><p className="text-sm text-slate-600">{row.product.brand_name || "Unbranded"}</p><p className="mt-1 text-lg font-bold text-teal-900">Size {row.variant.size || "Standard"} · {row.variant.color || "No colour"}</p></div>
          <p>{row.quantity} pieces × {money(row.cost)} cost</p><p className="text-lg font-bold">{money(purchaseTotal([row]))}</p>
          <div className="flex flex-wrap gap-2"><Button variant="secondary" disabled={locked} onClick={() => { setEditing(row); setEditQuantity(String(row.quantity)); setEditCost(row.cost); }}>Edit quantity / cost</Button><Button variant="ghost" disabled={locked} onClick={() => props.update({ rows: props.draft.rows.filter(item => item.variant.variant_id !== row.variant.variant_id) })}><Trash2 size={18} /> Remove</Button></div>
        </article>)}{!props.draft.rows.length && <p className="p-5 text-slate-600">Choose a product and exact size, then enter quantity and purchase cost. Repeated entries at the same cost combine into one row.</p>}</div>
        <fieldset disabled={locked} className="space-y-4 p-4">
          <h2 className="text-xl font-bold">Payment</h2>
          <PaymentChoices value={props.draft.payment} onChange={value => props.update({ payment: value })} />
          <label className="field-label">Amount paid<input className="field-input text-lg" type="number" min="0" max={total} step="0.01" value={props.draft.paid} onChange={event => props.update({ paid: event.target.value })} /></label>
          <Button variant="secondary" disabled={!props.draft.rows.length} onClick={() => props.update({ paid: total })}>Pay full amount</Button>
          <dl className="space-y-3 border-t pt-4"><div className="flex justify-between gap-3"><dt>Purchase total</dt><dd className="text-xl font-bold">{money(total)}</dd></div><div className="flex justify-between gap-3"><dt>Outstanding balance</dt><dd className="text-xl font-bold">{money(balance)}</dd></div></dl>
          <p className="text-sm text-slate-600">Leave amount paid at zero for an unpaid purchase. Cash or UPI records the payment method; it does not mark the invoice paid.</p>
          {!paymentValid && <p role="alert" className="text-red-800">Choose Cash or UPI and enter an amount paid from zero to the purchase total, using up to two decimal places.</p>}
        </fieldset>
      </section>
    </div>
    <footer className="stock-entry-summary"><div><strong>{totals.products} products · {totals.variants} sizes · {totals.pieces} pieces</strong><span className="block text-xl font-extrabold">{money(total)}</span></div><Button className="min-h-12" disabled={props.busy || props.photoBusy || !props.saved || !props.draft.rows.length || (!props.draft.confirming && !paymentValid)} onClick={() => props.draft.confirming ? props.save() : setReview(true)}>{props.busy ? "Saving…" : "Confirm Purchase"}</Button></footer>
    <Dialog open={Boolean(props.choice)} title={props.choice?.product.name || "Add purchased item"} description={`Size ${props.choice?.variant.size || "Standard"} · ${props.choice?.variant.color || "No colour"}`} onClose={props.closeChoice}>
      <div className="space-y-4">
        <label className="field-label">Quantity<div className="flex gap-2"><Button variant="secondary" aria-label="Decrease purchase quantity" disabled={Number(props.quantity) <= 1} onClick={() => props.setQuantity(String(Number(props.quantity) - 1))}><Minus size={20} /></Button><input autoFocus aria-label="Quantity" className="field-input min-w-0 text-center text-xl" type="number" min="1" max="100000" step="1" value={props.quantity} onChange={event => props.setQuantity(event.target.value)} /><Button variant="secondary" aria-label="Increase purchase quantity" disabled={Number(props.quantity) >= 100000} onClick={() => props.setQuantity(String(Number(props.quantity) + 1))}><Plus size={20} /></Button></div></label>
        <label className="field-label">Purchase cost per piece<input className="field-input text-xl" aria-label="Purchase cost per piece" type="number" min="0" step="0.01" value={props.cost} onChange={event => props.setCost(event.target.value)} /><span className="text-sm font-normal">Check the cost against your supplier invoice.</span></label>
        <details><summary className="cursor-pointer py-3 font-semibold">Selling price</summary><label className="field-label">Selling price per piece<input className="field-input" type="number" min="0" step="0.01" value={props.price} onChange={event => props.setPrice(event.target.value)} /></label></details>
        {props.error && <ErrorState message={props.error} />}
        <Button className="w-full" disabled={locked || !itemValid} onClick={props.add}>Add to purchase</Button>
      </div>
    </Dialog>
    <Dialog open={Boolean(editing)} title="Edit purchased quantity and cost" description={`${editing?.product.name} · Size ${editing?.variant.size || "Standard"}`} onClose={() => setEditing(null)}>
      <div className="space-y-4"><label className="field-label">Quantity<input className="field-input" type="number" min="1" max="100000" value={editQuantity} onChange={event => setEditQuantity(event.target.value)} /></label><label className="field-label">Cost per piece<input className="field-input" type="number" min="0" step="0.01" value={editCost} onChange={event => setEditCost(event.target.value)} /></label><p>Changing cost applies to all pieces in this row.</p><Button disabled={locked || !validStockQuantity(Number(editQuantity)) || !validPurchaseMoney(editCost)} onClick={() => { props.update({ rows: props.draft.rows.map(row => row.variant.variant_id === editing?.variant.variant_id ? { ...row, quantity: Number(editQuantity), cost: editCost } : row) }); setEditing(null); }}>Update purchase draft</Button></div>
    </Dialog>
    <Dialog open={props.resume} title="Unfinished purchase" description={`${totals.pieces} pieces · ${money(total)} saved. Stock has not changed unless a confirmation is pending.`} onClose={props.continueDraft}><div className="flex flex-wrap gap-3"><Button onClick={props.continueDraft}>Continue Purchase</Button><Button variant="secondary" disabled={Boolean(props.draft.confirming)} onClick={() => setDiscardOpen(true)}>Discard Draft</Button></div></Dialog>
    <ConfirmDialog open={review} title="Confirm this purchase?" description={`${supplierName} · ${props.draft.date} · ${totals.pieces} pieces. Total ${money(total)}, paid ${money(paid)} by ${props.draft.payment}, outstanding ${money(balance)}. Confirming adds the exact sizes to inventory and records the purchase.`} confirmLabel="Confirm Purchase" loading={props.busy} onCancel={() => setReview(false)} onConfirm={() => { setReview(false); props.save(); }} />
    <ConfirmDialog open={discardOpen} title="Discard this purchase draft?" description="Staged items and payment details will be removed. Confirmed inventory and supplier accounts will stay the same." confirmLabel="Discard Draft" onCancel={() => setDiscardOpen(false)} onConfirm={() => { props.discard(); setDiscardOpen(false); }} />
  </div>;
}
