import type { LucideIcon } from "lucide-react";

import { cn } from "../lib/utils";

type Tone = "default" | "success" | "warning" | "danger" | "accent";

const tones: Record<Tone, string> = {
  default: "bg-surface text-foreground",
  success: "border-emerald-200 bg-emerald-50 text-emerald-950",
  warning: "border-amber-200 bg-amber-50 text-amber-950",
  danger: "border-rose-200 bg-rose-50 text-rose-950",
  accent: "border-primary-200 bg-primary-50 text-primary-950",
};

export default function SummaryTile({ label, value, hint, icon: Icon, tone = "default", prominent = false }: { label: string; value: string | number; hint?: string; icon?: LucideIcon; tone?: Tone; prominent?: boolean }) {
  return (
    <div className={cn("rounded-xl border p-4 shadow-sm", tones[tone], prominent && "p-5")}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-sm font-semibold opacity-70">{label}</div>
          <strong className={cn("mt-1 block text-2xl tracking-tight", prominent && "text-3xl")}>{value}</strong>
          {hint ? <div className="mt-1 text-xs font-medium opacity-70">{hint}</div> : null}
        </div>
        {Icon ? <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white/70"><Icon size={21} aria-hidden="true" /></span> : null}
      </div>
    </div>
  );
}
