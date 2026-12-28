import type { SloppieStatus } from "@/lib/sloppie";

const STATUS_STYLES: Record<SloppieStatus, string> = {
  kept: "border-emerald-600/30 bg-emerald-500/10 text-emerald-700 dark:border-emerald-400/30 dark:text-emerald-300",
  salvaged:
    "border-amber-600/30 bg-amber-500/10 text-amber-800 dark:border-amber-400/30 dark:text-amber-300",
  discarded: "border-border bg-surface text-muted",
  refuted:
    "border-rose-600/30 bg-rose-500/10 text-rose-700 dark:border-rose-400/30 dark:text-rose-300",
};

export function SloppieStatusBadge({ status }: { status: SloppieStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded border px-1.5 py-0.5 font-mono text-[11px] leading-none font-medium tracking-tight ${STATUS_STYLES[status]}`}
    >
      {status}
    </span>
  );
}

export function SloppieModelTag({ model }: { model: string }) {
  return (
    <span className="inline-flex items-center rounded border border-border bg-surface/80 px-1.5 py-0.5 font-mono text-[11px] leading-none text-muted">
      {model}
    </span>
  );
}
