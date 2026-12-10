import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, Banknote, Boxes, CalendarDays, IndianRupee, Package, ReceiptText, ShoppingBag, Smartphone, TrendingUp, WalletCards } from "lucide-react";
import { api } from "../api/client";
import EmptyState from "../components/EmptyState";
import ErrorState from "../components/ErrorState";
import { SkeletonRows } from "../components/LoadingState";
import PageHeader from "../components/PageHeader";
import SummaryTile from "../components/SummaryTile";
import { Button } from "../components/ui/button";
import { useAuth } from "../hooks/useAuth";
import type { SalesDashboard } from "../types";
import { money, shortDate } from "../utils/format";

type Preset = "today" | "yesterday" | "week" | "month" | "custom";
const periodNames: Record<Preset, string> = { today: "Today", yesterday: "Yesterday", week: "This week", month: "This month", custom: "Selected period" };

export default function SalesDashboardPage() {
  const { user } = useAuth();
  const [preset, setPreset] = useState<Preset>("today");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const params = new URLSearchParams({ preset });
  if (preset === "custom" && startDate && endDate) { params.set("start_date", startDate); params.set("end_date", endDate); }
  const enabled = preset !== "custom" || Boolean(startDate && endDate);
  const query = useQuery({ queryKey: ["sales-dashboard", preset, startDate, endDate], queryFn: () => api.get<SalesDashboard>(`/sales/dashboard?${params}`), enabled });
  const integrityQuery = useQuery({ queryKey: ["inventory-reconciliation-summary"], queryFn: () => api.get<{ critical_mismatches: number }>("/inventory/reconciliation/summary"), enabled: user?.role === "OWNER" || user?.role === "MANAGER" });
  const shopQuery = useQuery({ queryKey: ["shop-summary"], queryFn: () => api.get<{ supplier_payable: string; customer_receivable: string; inventory_retail_value: string; today_expenses: string; today_units_sold: number; low_stock_count: number; out_of_stock_count: number }>("/dashboard/shop-summary"), enabled: ["OWNER", "MANAGER", "ACCOUNTANT", "VIEWER"].includes(user?.role ?? "") });
  const backup = useQuery({ queryKey: ["backup-status"], queryFn: () => api.get<{ health: string }>("/security/backup-status"), enabled: user?.role === "OWNER" });
  const data = query.data;
  const discrepancies = integrityQuery.data?.critical_mismatches ?? 0;

  return <>
    <PageHeader title="Dashboard" subtitle="Today at Rainbow Fashions — sales, payments and anything needing attention." />
    {discrepancies ? <div className="status-panel-danger mb-5 flex items-center gap-3"><AlertTriangle size={20} /><div><strong>{discrepancies} stock issue{discrepancies === 1 ? "" : "s"} need attention</strong><div className="mt-0.5 text-xs">Open Inventory Integrity before making corrections.</div></div></div> : null}
    <div className="mb-6 flex flex-col gap-3 rounded-xl border bg-white p-3 shadow-sm lg:flex-row lg:items-center lg:justify-between">
      <div className="flex gap-2 overflow-x-auto pb-1" aria-label="Dashboard period">{([['today','Today'],['yesterday','Yesterday'],['week','This Week'],['month','This Month'],['custom','Custom']] as Array<[Preset,string]>).map(([value, label]) => <Button key={value} type="button" size="sm" variant={preset === value ? "default" : "ghost"} className="min-h-11 shrink-0 px-4" onClick={() => setPreset(value)}>{label}</Button>)}</div>
      {preset === "custom" ? <div className="grid gap-2 sm:grid-cols-[auto_1fr_auto_1fr] sm:items-center"><CalendarDays size={18} className="hidden text-muted sm:block" /><input aria-label="Start date" className="field-input" type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} /><span className="hidden text-sm text-muted sm:block">to</span><input aria-label="End date" className="field-input" type="date" min={startDate} value={endDate} onChange={(event) => setEndDate(event.target.value)} /></div> : null}
    </div>
    {!enabled ? <EmptyState icon={CalendarDays} title="Choose a date range" description="Select both dates to see the shop summary." /> : query.isLoading ? <SkeletonRows rows={7} /> : query.error || !data ? <ErrorState message={query.error instanceof Error ? query.error.message : "Dashboard could not be loaded. Try again."} /> : <div className="space-y-6">
      <section aria-label="Selected period performance"><div className="mb-3"><h2 className="text-lg font-extrabold text-slate-950">{periodNames[preset]} at a glance</h2><p className="text-sm text-muted">The numbers staff need first.</p></div><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryTile prominent tone="accent" label="Sales" value={money(data.selected.sales)} icon={IndianRupee} />
        <SummaryTile prominent label="Bills" value={data.selected.orders} hint="completed bills" icon={ReceiptText} />
        <SummaryTile prominent label="Items sold today" value={shopQuery.data?.today_units_sold ?? "—"} icon={ShoppingBag} />
        <SummaryTile prominent tone={Number(shopQuery.data?.today_expenses ?? 0) ? "warning" : "default"} label="Expenses today" value={money(shopQuery.data?.today_expenses ?? 0)} icon={Banknote} />
      </div></section>
      <section className="ds-surface p-5"><div className="mb-4"><h2 className="text-lg font-extrabold">Payments received</h2><p className="mt-1 text-sm text-muted">Collection for {periodNames[preset].toLowerCase()}; historical methods remain available below.</p></div><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <SummaryTile label="Cash" value={money(data.collection?.cash ?? 0)} icon={Banknote} />
        <SummaryTile label="UPI" value={money(data.collection?.upi ?? 0)} icon={Smartphone} />
        <SummaryTile tone="accent" label="Total collection" value={money(data.collection?.total ?? data.selected.sales)} icon={WalletCards} />
      </div><details className="mt-4"><summary className="cursor-pointer py-3 font-semibold">Historical payment summary</summary><p>Card {money(data.collection?.card ?? 0)} · Bank {money(data.collection?.bank ?? 0)} · Other {money(data.collection?.other ?? 0)} · Unpaid credit sales {money(data.collection?.credit ?? 0)}</p><p className="mt-1 text-sm text-muted">Total collection includes paid historical methods. Unpaid credit remains in customer receivables.</p></details></section>
      {shopQuery.error ? <ErrorState message="Shop balances could not be loaded. Refresh to try again." /> : null}
      <section><div className="mb-3"><h2 className="text-lg font-extrabold">Stock and accounts</h2><p className="text-sm text-muted">Actionable shop health, without technical detail.</p></div><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryTile tone={shopQuery.data?.low_stock_count ? "warning" : "success"} label="Low stock sizes" value={shopQuery.data?.low_stock_count ?? "—"} icon={AlertTriangle} />
        <SummaryTile tone={shopQuery.data?.out_of_stock_count ? "warning" : "success"} label="Out of stock sizes" value={shopQuery.data?.out_of_stock_count ?? "—"} icon={Package} />
        <SummaryTile label="Inventory value" value={money(data.inventory_value ?? 0)} icon={Boxes} />
        <SummaryTile tone={discrepancies ? "danger" : "success"} label="Stock discrepancies" value={integrityQuery.error ? "Check unavailable" : integrityQuery.isLoading ? "Checking…" : discrepancies} icon={AlertTriangle} />
        <SummaryTile label="Supplier payable" value={money(shopQuery.data?.supplier_payable ?? 0)} icon={WalletCards} />
        <SummaryTile label="Customer receivable" value={money(shopQuery.data?.customer_receivable ?? 0)} icon={ReceiptText} />
        <SummaryTile label="Inventory retail value" value={money(shopQuery.data?.inventory_retail_value ?? 0)} icon={TrendingUp} />
        {user?.role === "OWNER" ? <SummaryTile tone={backup.data?.health === "HEALTHY" ? "success" : "warning"} label="Backup status" value={backup.error ? "Check unavailable" : backup.data?.health || "Checking…"} icon={Boxes} /> : null}
      </div></section>
      <div className="grid gap-5 xl:grid-cols-2">
        <section className="ds-surface overflow-hidden"><h2 className="flex items-center gap-2 border-b px-5 py-4 text-lg font-extrabold"><AlertTriangle size={19} className="text-amber-600" /> Low stock alerts</h2><div className="divide-y">{data.low_stock.map((item) => <div key={item.id} className="flex items-center justify-between gap-4 px-5 py-4"><div className="min-w-0"><div className="truncate font-bold">{item.name}</div><div className="mt-0.5 text-xs text-muted">Minimum {item.minimum_stock}</div></div><span className="ds-badge bg-amber-100 text-amber-900">{item.current_stock} left</span></div>)}{!data.low_stock.length ? <EmptyState icon={Package} title="Stock levels look good" description="Low-stock products will appear here." /> : null}</div></section>
        <section className="ds-surface overflow-hidden"><h2 className="border-b px-5 py-4 text-lg font-extrabold">Recent sales</h2><div className="divide-y">{data.recent_sales.map((sale) => <div key={sale.id} className="flex items-center justify-between gap-4 px-5 py-4"><div className="min-w-0"><div className="truncate font-bold">{sale.invoice_number}</div><div className="mt-0.5 truncate text-xs text-muted">{sale.customer_name || "Walk-in"} · {sale.payment_mode} · {shortDate(sale.sale_date)}</div></div><strong className="shrink-0 text-primary-800">{money(sale.total_amount)}</strong></div>)}{!data.recent_sales.length ? <EmptyState icon={ReceiptText} title="No sales in this period" description="Completed bills will appear here." /> : null}</div></section>
      </div>
    </div>}
  </>;
}
