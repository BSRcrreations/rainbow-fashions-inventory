import { Check } from "lucide-react";

import { cn } from "../lib/utils";

export default function WorkflowSteps({ steps, current }: { steps: string[]; current: number }) {
  return (
    <ol aria-label="Workflow progress" className="grid gap-2 sm:grid-cols-3 xl:grid-cols-6">
      {steps.map((step, index) => {
        const number = index + 1;
        const complete = number < current;
        const active = number === current;
        return (
          <li
            key={step}
            aria-current={active ? "step" : undefined}
            className={cn(
              "flex min-h-14 items-center gap-3 rounded-xl border px-3 py-2.5 text-sm font-semibold",
              complete && "border-primary-200 bg-primary-50 text-primary-900",
              active && "border-primary-600 bg-white text-primary-900 shadow-sm ring-2 ring-primary-100",
              !complete && !active && "border-border bg-surface-subtle text-muted",
            )}
          >
            <span className={cn("grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs font-extrabold", complete || active ? "bg-primary-700 text-white" : "bg-slate-200 text-slate-600")}>
              {complete ? <Check size={16} aria-hidden="true" /> : number}
            </span>
            <span>{step}</span>
          </li>
        );
      })}
    </ol>
  );
}
