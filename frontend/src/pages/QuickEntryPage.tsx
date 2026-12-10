import { useStoreSettings } from "../hooks/useStoreSettings";
import QuickPurchaseView from "../components/QuickPurchaseView";
import { purchaseBusinessDate, validPurchaseMoney } from "../components/quickPurchaseLogic";
import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../api/client";
import { useAuth } from "../hooks/useAuth";
import { useDraftAttachment } from "../hooks/useDraftAttachment";
import { useDurableDraft } from "../hooks/useDurableDraft";
import { draftKey, prepareSubmission, removeDraft, readDraft } from "../utils/draftStorage";
import type { Product, Purchase, SaleCatalogProduct, SaleCatalogVariant, StockScanSession } from "../types";
import StockEntryView from "../components/StockEntryView";
import { stockEntryTotals, validStockQuantity } from "../components/stockEntryLogic";

export type QuickRow = { product: SaleCatalogProduct; variant: SaleCatalogVariant; quantity: number; cost: string; price: string };
export type QuickDraft = { confirming?: boolean; documentId?: string; sessionId: string; version?: number; rows: QuickRow[]; supplierId: string; supplierName: string; date: string; invoice: string; notes: string; payment: string; paid: string; photoName?: string };
function initialDraft(zone = "Asia/Kolkata"): QuickDraft { return { sessionId: crypto.randomUUID(), rows: [], supplierId: "", supplierName: "Local Wholesale", date: purchaseBusinessDate(zone), invoice: "", notes: "", payment: "CASH", paid: "0" }; }
function mergeQuickRow(rows: QuickRow[], next: QuickRow): QuickRow[] {
  const found = rows.some((row) => row.variant.variant_id === next.variant.variant_id);
  return found ? rows.map((row) => row.variant.variant_id === next.variant.variant_id ? { ...next, quantity: row.quantity + next.quantity } : row) : [...rows, next];
}

export default function QuickEntryPage({ purchase = false }: { purchase?: boolean }) {
  const { user } = useAuth(); const queryClient = useQueryClient();
  const key = draftKey(user, purchase ? "quick-purchase" : "quick-stock");
  const [initial] = useState(() => initialDraft()); const { value: draft, setValue: setDraft, saved, clear } = useDurableDraft(key, initial);
  const [resume, setResume] = useState(() => readDraft<QuickDraft>(key, initial).rows.length > 0);
  const [choice, setChoice] = useState<{ product: SaleCatalogProduct; variant: SaleCatalogVariant } | null>(null);
  const [quantity, setQuantity] = useState("1"); const [cost, setCost] = useState(""); const [price, setPrice] = useState("");
  const [busy, setBusy] = useState(false); const inFlight = useRef(false); const [error, setError] = useState(""); const [purchaseResult, setPurchaseResult] = useState<Purchase | null>(null);
  const { file: photo, busy: photoBusy, error: photoError, select: selectPhoto } = useDraftAttachment(`${key}:photo`, purchase);
  const suppliers = useQuery({ queryKey: ["quick-suppliers"], queryFn: () => api.get<Array<{ id: string; name: string }>>("/suppliers"), enabled: purchase });
  const [previousCost, setPreviousCost] = useState("");
  const [stockResult, setStockResult] = useState<ReturnType<typeof stockEntryTotals> | null>(null);

  const settings = useStoreSettings();
  const dateTouched = useRef(false);
  const [hadDraft] = useState(() => readDraft<QuickDraft | null>(key, null) !== null);
  useEffect(() => {
    if (purchase && settings.data?.timezone && !hadDraft && !dateTouched.current && !draft.documentId && !draft.rows.length) {
      setDraft(current => ({ ...current, date: purchaseBusinessDate(settings.data.timezone) }));
    }
  }, [purchase, settings.data?.timezone, hadDraft, draft.documentId, draft.rows.length, setDraft]);
  function update(patch: Partial<QuickDraft>) { if (draft.confirming) return; if (patch.date !== undefined) dateTouched.current = true; setDraft((current) => ({ ...current, ...patch })); setPurchaseResult(null); }
  const selectionVersion = useRef(0);
  const costEdited = useRef(false);
  function enterCost(value: string) { costEdited.current = true; setCost(value); }
  async function choose(product: SaleCatalogProduct, variant: SaleCatalogVariant) {
    if (draft.confirming || busy) return;
    const version = ++selectionVersion.current;
    costEdited.current = false; setPreviousCost("");
    setChoice({ product, variant }); setQuantity("1"); setCost(""); setPrice(variant.selling_price);
    try { const detail = await api.get<Product>(`/products/${product.product_id}`); const exact = detail.variants.find((item) => item.id === variant.variant_id); if (exact && version === selectionVersion.current) { setPreviousCost(exact.last_purchase_cost); if (!costEdited.current) setCost(exact.last_purchase_cost); } } catch { /* Cost remains explicitly optional for stock and required for purchase. */ }
  }
  async function sync(current: QuickDraft): Promise<QuickDraft> {
    if (purchase) {
      const payload = { supplier_id: current.supplierId || null, supplier_name: current.supplierName || "Local Wholesale", purchase_date: current.date, invoice_number: current.invoice || null, notes: current.notes || null, payment_mode: current.payment, amount_paid: current.paid || "0", items: current.rows.map((row) => ({ product_variant_id: row.variant.variant_id, quantity: row.quantity, purchase_cost: row.cost || "0", selling_price: row.price || null })) };
      let document: Purchase;
      if (!current.documentId) {
        const submission = prepareSubmission(`${key}:create`, payload);
        document = await api.post<Purchase>("/purchases/quick", submission.payload, { "Idempotency-Key": submission.key });
        current = { ...current, documentId: document.id, version: document.version };
        setDraft(current); removeDraft(`${key}:create`);
        document = await api.put<Purchase>(`/purchases/${document.id}/quick`, { ...payload, version: document.version });
      } else {
        document = await api.get<Purchase>(`/purchases/${current.documentId}`);
        if (document.status === "CONFIRMED") throw new Error("This purchase was already confirmed. Open the purchase history to review it before starting another entry.");
        document = await api.put<Purchase>(`/purchases/${document.id}/quick`, { ...payload, version: current.version ?? document.version });
      }
      current = { ...current, documentId: document.id, version: document.version };
      setDraft(current);
      if (photo) { const form = new FormData(); form.append("file", photo); await api.post(`/purchases/${document.id}/attachment`, form); current = { ...current, photoName: photo.name }; setDraft(current); void selectPhoto(null); }
      return current;
    }
    let session = await api.post<StockScanSession>("/stock-scan/sessions", { session_id: current.sessionId, mode: "DAILY_STOCK", quantity_mode: "QUANTITY_ENTRY", reference: "Daily stock entry" });
    if (session.status === "CONFIRMED") throw new Error("This stock entry was already confirmed. Check stock history before starting another entry.");
    for (const item of session.items.filter((item) => !current.rows.some((row) => row.variant.variant_id === item.product_variant_id))) { await api.delete(`/stock-scan/sessions/${session.id}/items/${item.id}`, { expected_session_updated_at: session.updated_at }); session = await api.get<StockScanSession>(`/stock-scan/sessions/${session.id}`); }
    for (const row of current.rows) session = await api.post<StockScanSession>(`/stock-scan/sessions/${session.id}/quick-items`, { product_variant_id: row.variant.variant_id, quantity: row.quantity, ...(row.cost ? { unit_cost: row.cost } : {}) });
    current = { ...current, documentId: session.id }; setDraft(current); return current;
  }
  async function add() {
    const count = Number(quantity); if (!choice || (purchase ? !Number.isInteger(count) || count < 1 : !validStockQuantity(count)) || (!purchase && count + (draft.rows.find(row => row.variant.variant_id === choice.variant.variant_id)?.quantity ?? 0) > 100000) || (purchase && cost === "") || (cost && (!Number.isFinite(Number(cost)) || Number(cost) < 0))) { setError("Enter a whole quantity and a valid purchase cost."); return; }
    const previous = draft.rows.find(row => row.variant.variant_id === choice.variant.variant_id);
    if (purchase && (!validStockQuantity(count + (previous?.quantity ?? 0)) || !validPurchaseMoney(cost) || !validPurchaseMoney(price))) { setError("Enter whole pieces and valid prices with up to two decimal places."); return; }
    if (purchase && previous && Number(previous.cost) !== Number(cost)) { setError("This size is already in your purchase at a different cost. Edit its existing row to change the cost for all pieces."); return; }
    const next = { ...draft, rows: mergeQuickRow(draft.rows, { ...choice, quantity: count, cost, price }) }; setDraft(next); setChoice(null); setError(""); setPurchaseResult(null);
    if (inFlight.current) return; inFlight.current = true; setBusy(true);
    try { await sync(next); } catch (cause) { setError(`${cause instanceof Error ? cause.message : "Unable to connect."} Your draft remains safe. Try Save again when connected.`); } finally { setBusy(false); inFlight.current = false; }
  }
  async function addSizes(rows: QuickRow[]) {
    if (inFlight.current || draft.confirming) return;
    let nextRows = draft.rows;
    for (const row of rows) {
      const existing = nextRows.find(item => item.variant.variant_id === row.variant.variant_id);
      if (!validStockQuantity(row.quantity + (existing?.quantity ?? 0)) || !validPurchaseMoney(row.cost)) { setError("Check each selected size's quantity and cost."); return; }
      if (existing && Number(existing.cost) !== Number(row.cost)) { setError("A selected size is already staged at a different cost. Edit its existing row first."); return; }
      nextRows = mergeQuickRow(nextRows, row);
    }
    const next = { ...draft, rows: nextRows };
    setDraft(next); setChoice(null); setError(""); setPurchaseResult(null);
    inFlight.current = true; setBusy(true);
    try { await sync(next); } catch (cause) { setError(`${cause instanceof Error ? cause.message : "Unable to connect."} Your purchase draft is saved. Retry when connected.`); }
    finally { inFlight.current = false; setBusy(false); }
  }
  async function finish() {
    if (inFlight.current || photoBusy || !draft.rows.length || !saved) return; inFlight.current = true; setBusy(true); setError("");
    try { const current = draft.confirming ? draft : await sync(draft); setDraft({ ...current, confirming: true }); const confirmed = await api.post<StockScanSession | Purchase>(purchase ? `/purchases/${current.documentId}/confirm` : `/stock-scan/sessions/${current.documentId}/confirm`, {});
      if (!purchase) {
        const session = confirmed as StockScanSession;
        if (session.status !== "CONFIRMED") throw new Error("Stock is not yet confirmed. Keep this entry and check again.");
        setStockResult({ products: new Set(session.items.map(item => item.product_id)).size, variants: session.items.length, pieces: session.items.reduce((sum, item) => sum + item.base_quantity, 0) });
      }
      if (purchase) {
        const document = confirmed as Purchase;
        if (document.status !== "CONFIRMED") throw new Error("Purchase is not yet confirmed. Keep the draft and check again.");
        setPurchaseResult(document);
      }
      clear(); removeDraft(`${key}:create`); setDraft(initialDraft(settings.data?.timezone)); void selectPhoto(null); for (const query of ["pos-variant-catalog", "products", "inventory-products", "stock-history", "sales-dashboard", "purchases", "inventory-reconciliation", "adjustment-products", "suppliers", "supplier", "reports"]) void queryClient.invalidateQueries({ queryKey: [query] }); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to save. Your draft remains saved; retry this same entry."); }
    finally { inFlight.current = false; setBusy(false); }
  }
  function discard() { if (draft.confirming) return; clear(); removeDraft(`${key}:create`); setDraft(initialDraft(settings.data?.timezone)); void selectPhoto(null); setResume(false); }
  if (!purchase) return <StockEntryView rows={draft.rows} saved={saved} busy={busy} pending={Boolean(draft.confirming)} error={error} resume={resume} onResume={() => setResume(false)} onDiscard={discard} onChoose={(product, variant) => void choose(product, variant)} onRows={rows => update({ rows })} onSave={() => void finish()} result={stockResult} onMore={() => setStockResult(null)} choice={choice} onCloseChoice={() => setChoice(null)} quantity={quantity} onQuantity={setQuantity} cost={cost} onCost={enterCost} onAdd={() => void add()} />;
  return <QuickPurchaseView addSizes={rows => void addSizes(rows)} previousCost={previousCost} draft={draft} saved={saved} busy={busy} error={error || photoError} suppliers={suppliers.data ?? []} suppliersError={Boolean(suppliers.error)} update={update} choose={(product, variant) => void choose(product, variant)} choice={choice} closeChoice={() => setChoice(null)} quantity={quantity} setQuantity={setQuantity} cost={cost} setCost={enterCost} price={price} setPrice={setPrice} add={() => void add()} save={() => void finish()} resume={resume} continueDraft={() => setResume(false)} discard={discard} result={purchaseResult} more={() => setPurchaseResult(null)} photo={photo} photoBusy={photoBusy} photoName={draft.photoName} selectPhoto={file => void selectPhoto(file)} />;
}
