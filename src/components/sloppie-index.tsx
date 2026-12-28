"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  SloppieModelTag,
  SloppieStatusBadge,
} from "@/components/sloppie-badges";
import {
  SLOPPIE_STATUSES,
  filterSloppieEntries,
  getDistinctSloppieModels,
  type SloppieMeta,
  type SloppieStatusFilter,
} from "@/lib/sloppie";

interface SloppieIndexProps {
  entries: SloppieMeta[];
}

const STATUS_OPTIONS: readonly SloppieStatusFilter[] = [
  "all",
  ...SLOPPIE_STATUSES,
];

export function SloppieIndex({ entries }: SloppieIndexProps) {
  const [selectedStatus, setSelectedStatus] =
    useState<SloppieStatusFilter>("all");
  const [selectedModel, setSelectedModel] = useState<string>("all");

  const models = useMemo(() => getDistinctSloppieModels(entries), [entries]);

  const statusCounts = useMemo(() => {
    const scoped =
      selectedModel === "all"
        ? entries
        : entries.filter((entry) => entry.model === selectedModel);
    const counts: Record<SloppieStatusFilter, number> = {
      all: scoped.length,
      kept: 0,
      salvaged: 0,
      discarded: 0,
      refuted: 0,
    };
    for (const entry of scoped) {
      counts[entry.status] += 1;
    }
    return counts;
  }, [entries, selectedModel]);

  const filteredEntries = useMemo(
    () =>
      filterSloppieEntries(entries, {
        status: selectedStatus,
        model: selectedModel,
      }),
    [entries, selectedStatus, selectedModel],
  );

  const isFiltered = selectedStatus !== "all" || selectedModel !== "all";

  if (entries.length === 0) {
    return (
      <p className="font-mono text-xs text-muted">
        No sloppie logs published yet.
      </p>
    );
  }

  return (
    <div className="space-y-6">
      <section
        aria-label="Filter sloppie logs"
        className="space-y-3 rounded-md border border-border bg-surface/60 p-4"
      >
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1.5 font-mono text-[11px] tracking-wide text-muted uppercase">
            Status
          </span>
          {STATUS_OPTIONS.map((status) => {
            const active = selectedStatus === status;
            return (
              <button
                key={status}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedStatus(status)}
                className={`cursor-pointer rounded border px-2 py-1 font-mono text-xs transition-colors ${
                  active
                    ? "border-fg bg-fg text-bg"
                    : "border-border bg-bg text-muted hover:border-fg/40 hover:text-fg"
                }`}
              >
                {status}{" "}
                <span className={active ? "opacity-75" : "opacity-60"}>
                  ({statusCounts[status]})
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <label className="flex items-center gap-2 font-mono text-xs text-muted">
            <span className="text-[11px] tracking-wide uppercase">Model</span>
            <select
              aria-label="Filter by model"
              value={selectedModel}
              onChange={(event) => setSelectedModel(event.target.value)}
              className="rounded border border-border bg-bg px-2 py-1 font-mono text-xs text-fg focus:border-fg focus:outline-none"
            >
              <option value="all">All models ({models.length})</option>
              {models.map((model) => (
                <option key={model} value={model}>
                  {model}
                </option>
              ))}
            </select>
          </label>

          <div className="flex items-center gap-3 font-mono text-xs text-muted">
            <span>
              Showing {filteredEntries.length} of {entries.length}
            </span>
            {isFiltered ? (
              <button
                type="button"
                onClick={() => {
                  setSelectedStatus("all");
                  setSelectedModel("all");
                }}
                className="cursor-pointer underline decoration-border underline-offset-4 transition-colors hover:text-fg hover:decoration-fg"
              >
                Reset
              </button>
            ) : null}
          </div>
        </div>
      </section>

      {filteredEntries.length === 0 ? (
        <div className="rounded-md border border-dashed border-border px-4 py-8 text-center">
          <p className="font-mono text-xs text-muted">
            No entries match the current filters.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-border">
          {filteredEntries.map((entry) => (
            <li key={entry.slug} className="py-5 first:pt-1 last:pb-0">
              <Link
                href={`/sloppie/${entry.slug}`}
                className="group block space-y-2"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="text-base font-medium text-fg underline-offset-4 group-hover:underline">
                    {entry.title}
                  </h2>
                  <time
                    dateTime={entry.date}
                    className="shrink-0 font-mono text-xs text-muted"
                  >
                    {entry.date}
                  </time>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <SloppieStatusBadge status={entry.status} />
                  <SloppieModelTag model={entry.model} />
                </div>

                <p className="text-sm leading-relaxed text-muted">
                  <span className="font-mono text-xs text-muted/80">
                    verdict:
                  </span>{" "}
                  {entry.verdict}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
