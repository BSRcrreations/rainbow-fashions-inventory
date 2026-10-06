import { useEffect, useMemo, useState } from "react";
import { BarChart3, Boxes, ChevronDown, ClipboardPenLine, DatabaseBackup, FileUp, FolderTree, LayoutDashboard, ListChecks, LogOut, Menu, Package, PackagePlus, Printer, ReceiptIndianRupee, ReceiptText, RotateCcw, ScanLine, Settings, ShieldCheck, ShoppingCart, Truck, UserRound, UsersRound, X } from "lucide-react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { routeAllowed } from "../routes/permissions";
import ConnectionStatus from "../components/ConnectionStatus";

const groups = [
  { label: "Dashboard", links: [{ to: "/", label: "Dashboard", icon: LayoutDashboard }] },
  { label: "Billing", links: [{ to: "/sales", label: "New Sale", icon: ShoppingCart }, { to: "/sales/history", label: "Sales History", icon: ReceiptText }, { to: "/sales/returns", label: "Returns / Exchanges", icon: RotateCcw }, { to: "/day-closing", label: "Day Closing", icon: ListChecks }] },
  { label: "Inventory", links: [{ to: "/stock", label: "Stock", icon: Boxes }, { to: "/stock/scan", label: "Scan & Add Stock", icon: ScanLine }, { to: "/stock/quick", label: "Quick Stock Entry", icon: PackagePlus }, { to: "/stock/opening-import", label: "Opening Stock Import", icon: FileUp }, { to: "/stock/adjustment", label: "Stock Adjustment", icon: ClipboardPenLine }, { to: "/stock/integrity", label: "Inventory Integrity", icon: ShieldCheck }] },
  { label: "Products", links: [{ to: "/products", label: "Products & Labels", icon: Package }, { to: "/categories-brands", label: "Categories & Brands", icon: FolderTree }] },
  { label: "Purchases", links: [{ to: "/purchases", label: "Purchases", icon: PackagePlus }, { to: "/purchases/quick", label: "Quick Purchase", icon: PackagePlus }, { to: "/purchases/returns", label: "Purchase Returns", icon: RotateCcw }, { to: "/suppliers", label: "Suppliers", icon: Truck }] },
  { label: "Customers", links: [{ to: "/customers", label: "Customers", icon: UsersRound }] },
  { label: "Expenses", links: [{ to: "/expenses", label: "Expenses", icon: ReceiptIndianRupee }] },
  { label: "Reports", links: [{ to: "/reports", label: "Reports", icon: BarChart3 }] },
  { label: "Administration", links: [{ to: "/users", label: "Users & Roles", icon: UsersRound }, { to: "/settings/security", label: "Security", icon: ShieldCheck }, { to: "/backup-status", label: "Backup Status", icon: DatabaseBackup }, { to: "/audit-log", label: "Audit Log", icon: ListChecks }, { to: "/store-settings", label: "Store Settings", icon: Settings }, { to: "/printer-settings", label: "Printer Settings", icon: Printer }] },
];

const storageKey = "rainbow-navigation-groups";
const pathMatches = (pathname: string, to: string) => to === "/" ? pathname === "/" : pathname === to || pathname.startsWith(`${to}/`);

function SidebarContent({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  const { user } = useAuth();
  const activeGroup = groups.find((group) => group.links.some((link) => pathMatches(pathname, link.to)))?.label ?? "Dashboard";
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() => {
    try { return { Dashboard: true, Billing: true, Inventory: true, ...JSON.parse(localStorage.getItem(storageKey) || "{}"), [activeGroup]: true }; }
    catch { return { Dashboard: true, Billing: true, Inventory: true, [activeGroup]: true }; }
  });
  function toggle(label: string) {
    setOpenGroups((current) => {
      const next = { ...current, [label]: !current[label] };
      localStorage.setItem(storageKey, JSON.stringify(next));
      return next;
    });
  }
  return <div className="flex h-full flex-col bg-primary-900 text-white">
    <div className="border-b border-white/10 px-5 py-5"><div className="text-xl font-extrabold tracking-tight">Rainbow Fashions</div><div className="mt-1 text-sm font-medium text-primary-100">Retail workspace</div></div>
    <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-3" aria-label="Main navigation">
      {groups.map((group) => {
        const links = group.links.filter((link) => user && routeAllowed(link.to, user.role));
        if (!links.length) return null;
        const expanded = Boolean(openGroups[group.label] || group.label === activeGroup);
        if (links.length === 1) {
          const link = links[0]; const Icon = link.icon;
          return <NavLink key={group.label} to={link.to} end={link.to === "/"} onClick={onNavigate} className={({ isActive }) => `focus-ring flex min-h-12 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold ${isActive ? "bg-white text-primary-900 shadow-sm" : "text-primary-50 hover:bg-white/10"}`}><Icon size={20} aria-hidden="true" /><span>{link.label}</span></NavLink>;
        }
        return <section key={group.label} className="rounded-xl">
          <button type="button" aria-expanded={expanded} onClick={() => toggle(group.label)} className="focus-ring flex min-h-11 w-full items-center justify-between rounded-lg px-3 text-xs font-extrabold uppercase tracking-[0.08em] text-primary-100 hover:bg-white/10"><span>{group.label}</span><ChevronDown size={16} className={`transition ${expanded ? "rotate-180" : ""}`} /></button>
          {expanded ? <div className="space-y-1 pb-2">{links.map((link) => { const Icon = link.icon; return <NavLink key={link.to} to={link.to} onClick={onNavigate} className={({ isActive }) => `focus-ring flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold ${isActive ? "bg-white text-primary-900 shadow-sm" : "text-white/90 hover:bg-white/10"}`}><Icon size={19} aria-hidden="true" /><span>{link.label}</span></NavLink>; })}</div> : null}
        </section>;
      })}
    </nav>
    <div className="border-t border-white/10 px-4 py-4"><div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-full bg-white/10"><UserRound size={19} /></span><div className="min-w-0"><div className="truncate text-sm font-bold">{user?.full_name}</div><div className="text-xs text-primary-100">{user?.role?.replace(/_/g, " ")}</div></div></div></div>
  </div>;
}

export default function AppLayout() {
  const { user, logout } = useAuth(); const location = useLocation(); const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  useEffect(() => { if (!mobileOpen) return; const close = (event: KeyboardEvent) => { if (event.key === "Escape") setMobileOpen(false); }; document.addEventListener("keydown", close); document.body.style.overflow = "hidden"; return () => { document.removeEventListener("keydown", close); document.body.style.overflow = ""; }; }, [mobileOpen]);
  const currentPage = useMemo(() => groups.flatMap((group) => group.links).filter((link) => pathMatches(location.pathname, link.to)).sort((a, b) => b.to.length - a.to.length)[0]?.label ?? "Rainbow Fashions", [location.pathname]);
  const showNewSaleShortcut = location.pathname !== "/sales" && user && routeAllowed("/sales", user.role);
  return <div className="min-h-screen bg-background text-foreground"><aside className="fixed inset-y-0 left-0 z-30 hidden w-[264px] lg:block"><SidebarContent pathname={location.pathname} /></aside>{mobileOpen ? <div className="fixed inset-0 z-40 lg:hidden"><button type="button" className="absolute inset-0 bg-slate-950/50" onClick={() => setMobileOpen(false)} aria-label="Close navigation" /><aside className="relative h-full w-[min(88vw,320px)] shadow-2xl"><SidebarContent pathname={location.pathname} onNavigate={() => setMobileOpen(false)} /><button type="button" className="absolute right-2 top-2 grid h-11 w-11 place-items-center rounded-lg text-white hover:bg-white/10" onClick={() => setMobileOpen(false)} aria-label="Close menu"><X size={22} /></button></aside></div> : null}<div className="lg:pl-[264px]"><header className="sticky top-0 z-20 flex min-h-16 items-center justify-between gap-3 border-b border-border bg-white/95 px-4 py-2 backdrop-blur md:px-6"><div className="flex min-w-0 items-center gap-3"><button type="button" className="focus-ring flex min-h-11 items-center gap-2 rounded-lg border px-3 lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open menu"><Menu size={22} /> <span className="hidden sm:inline">Menu</span></button><div className="min-w-0"><div className="truncate text-xs font-semibold uppercase tracking-wide text-muted">Rainbow Fashions</div><div className="truncate font-extrabold text-slate-950">{currentPage}</div></div></div><details className="group relative"><summary className="focus-ring flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-xl px-3 font-semibold text-slate-700 hover:bg-slate-100"><span className="grid h-8 w-8 place-items-center rounded-full bg-primary-100 text-primary-800"><UserRound size={17} /></span><span className="hidden max-w-44 truncate md:inline">{user?.full_name}</span><ChevronDown size={15} /></summary><div className="absolute right-0 mt-2 w-60 rounded-xl border bg-white p-2 shadow-xl"><div className="border-b px-3 py-2"><div className="truncate font-bold">{user?.full_name}</div><div className="mt-0.5 text-xs font-semibold text-muted">{user?.role?.replace(/_/g, " ")}</div></div><button type="button" onClick={() => { logout(); navigate("/login", { replace: true }); }} className="focus-ring mt-1 flex min-h-11 w-full items-center gap-2 rounded-lg px-3 text-left font-semibold text-slate-700 hover:bg-slate-100"><LogOut size={18} /> Sign out</button></div></details></header><ConnectionStatus /><main className="min-w-0 overflow-x-hidden px-4 py-5 pb-24 md:px-6 lg:px-8"><div key={`${user?.id}:${location.pathname}`} className="page-enter mx-auto w-full max-w-[1600px]"><Outlet /></div></main>{showNewSaleShortcut ? <button type="button" aria-label="Start new sale" onClick={() => navigate("/sales")} className="focus-ring fixed bottom-5 right-5 z-20 flex h-14 items-center gap-2 rounded-full bg-primary-700 px-5 font-bold text-white shadow-xl hover:bg-primary-800" data-testid="new-sale-shortcut"><ShoppingCart size={22} aria-hidden="true" /> New Sale</button> : null}</div></div>;
}
