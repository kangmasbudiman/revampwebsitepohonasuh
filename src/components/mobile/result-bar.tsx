"use client";

import { LayoutGrid, List as ListIcon } from "lucide-react";

export default function ResultBar({
  total,
  view,
  onView,
  labels,
}: {
  total: number;
  view: "grid" | "list";
  onView: (v: "grid" | "list") => void;
  labels: { count: string; grid: string; list: string };
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-1">
      <p className="text-sm font-bold text-zinc-800">
        <span className="text-xl font-extrabold text-emerald-700">{total.toLocaleString("id-ID")}</span>{" "}
        {labels.count}
      </p>
      <div
        role="radiogroup"
        aria-label="Tampilan"
        className="inline-flex items-center rounded-full border border-emerald-200 bg-white p-1"
      >
        {[
          { key: "grid" as const, label: labels.grid, Icon: LayoutGrid },
          { key: "list" as const, label: labels.list, Icon: ListIcon },
        ].map(({ key, label, Icon }) => {
          const aktif = view === key;
          return (
            <button
              key={key}
              type="button"
              role="radio"
              aria-checked={aktif}
              aria-label={label}
              onClick={() => onView(key)}
              className={`inline-flex min-h-10 min-w-[56px] items-center justify-center gap-1.5 rounded-full px-3 text-xs font-bold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                aktif ? "bg-emerald-700 text-white" : "text-emerald-700"
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden />
              {label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
