"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Leaf } from "lucide-react";
import FilterPanel from "./filter-panel";
import ResultBar from "./result-bar";
import TreeCard from "./tree-card";
import TreeListItem from "./tree-list-item";
import type { ActiveChip, MobileTree, Rentang } from "./types";

const VIEW_KEY = "pa_pohon_view";
const PANEL_KEY = "pa_pohon_filter_open";
const HALAMAN = 12;

type Params = Record<string, string | undefined>;

export default function MobileTreeExplorer({
  trees,
  provinsi,
  lokasi,
  harga,
  diameter,
  sort,
  viewAwal,
  provinsiList,
  desaList,
  hargaList,
  rentangDiameter,
  params,
  labels,
  locale,
}: {
  trees: MobileTree[];
  provinsi: string;
  lokasi: string;
  harga: number;
  diameter: string;
  sort: string;
  viewAwal: "grid" | "list";
  provinsiList: string[];
  desaList: { slug: string; nama: string; provinsi: string | null }[];
  hargaList: number[];
  rentangDiameter: Rentang[];
  params: Params;
  labels: Record<string, string>;
  locale: "id" | "en";
}) {
  const router = useRouter();
  const resultsRef = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(true);
  const [view, setView] = useState<"grid" | "list">(viewAwal);
  const [visible, setVisible] = useState(HALAMAN);
  const [loadingMore, setLoadingMore] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Preferensi: URL > localStorage > default (grid). Panel: sessionStorage.
  useEffect(() => {
    if (!params.view) {
      try {
        const saved = window.localStorage.getItem(VIEW_KEY);
        if ((saved === "grid" || saved === "list") && saved !== viewAwal) {
          router.replace(buildHref(params, { view: saved }));
        }
      } catch {}
    }
    try {
      const savedPanel = window.sessionStorage.getItem(PANEL_KEY);
      if (savedPanel === "closed") setExpanded(false);
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    try {
      window.sessionStorage.setItem(PANEL_KEY, expanded ? "open" : "closed");
    } catch {}
  }, [expanded]);

  // Lipat otomatis saat daftar pohon masuk viewport — tidak dibuka lagi saat scroll ke atas.
  useEffect(() => {
    const el = resultsRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setExpanded(false);
      },
      { threshold: 0.15 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  function perbarui(patch: Record<string, string | undefined>) {
    const next = { ...params, ...patch };
    delete next.page;
    const s = new URLSearchParams();
    for (const [k, v] of Object.entries(next)) if (v) s.set(k, v);
    const q = s.toString();
    router.push(q ? `/pohon?${q}` : "/pohon");
  }

  function gantiView(next: "grid" | "list") {
    if (next === view) return;
    setView(next);
    try {
      window.localStorage.setItem(VIEW_KEY, next);
    } catch {}
    perbarui({ view: next === "grid" ? undefined : next });
  }

  function gantiSort(next: string) {
    perbarui({ sort: next === "newest" ? undefined : next });
  }

  function reset() {
    perbarui({ provinsi: undefined, lokasi: undefined, harga: undefined, diameter: undefined });
  }

  function terapkan() {
    setExpanded(false);
    window.setTimeout(() => {
      document.getElementById("daftar-pohon")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 120);
  }

  function muatLagi() {
    if (loadingMore || visible >= trees.length) return;
    setLoadingMore(true);
    timer.current = setTimeout(() => {
      setVisible((v) => Math.min(v + HALAMAN, trees.length));
      setLoadingMore(false);
    }, 350);
  }

  const activeChips: ActiveChip[] = [];
  if (provinsi) activeChips.push({ key: "provinsi", label: provinsi });
  if (lokasi) activeChips.push({ key: "lokasi", label: desaList.find((d) => d.slug === lokasi)?.nama ?? lokasi });
  if (harga) activeChips.push({ key: "harga", label: `Rp${harga.toLocaleString("id-ID")}` });
  if (diameter) activeChips.push({ key: "diameter", label: rentangDiameter.find((r) => r.v === diameter)?.label ?? diameter });

  const tampil = trees.slice(0, visible);
  const kartuLabels = {
    available: labels.available,
    frozen: labels.frozen,
    perYear: labels.perYear,
  };
  const listLabels = { ...kartuLabels, adopt: labels.adopt, detail: labels.detail };

  return (
    <div className="px-4 pb-12">
      <FilterPanel
        expanded={expanded}
        onToggle={() => setExpanded((v) => !v)}
        provinsi={provinsi}
        lokasi={lokasi}
        harga={harga}
        diameter={diameter}
        provinsiList={provinsiList}
        desaList={desaList}
        hargaList={hargaList}
        rentangDiameter={rentangDiameter}
        total={trees.length}
        activeCount={activeChips.length}
        activeChips={activeChips}
        onProvinsi={(v) => perbarui({ provinsi: v || undefined, lokasi: undefined })}
        onLokasi={(v) => perbarui({ lokasi: v || undefined })}
        onHarga={(v) => perbarui({ harga: v ? String(v) : undefined })}
        onDiameter={(v) => perbarui({ diameter: v || undefined })}
        onReset={reset}
        onApply={terapkan}
        onRemoveChip={(key) => perbarui({ [key]: undefined } as Record<string, string | undefined>)}
        labels={labels}
      />

      <div id="daftar-pohon" ref={resultsRef} className="mt-6 scroll-mt-20">
        <ResultBar
          total={trees.length}
          view={view}
          onView={gantiView}
          labels={{ count: labels.treesAvailable, grid: labels.grid, list: labels.list }}
        />

        <div className="mt-4 flex items-center gap-2">
          <label htmlFor="sort-mobile" className="shrink-0 text-xs font-bold text-emerald-950">
            {labels.sortLabel}
          </label>
          <div className="relative min-w-0 flex-1">
            <Leaf className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-600" aria-hidden />
            <select
              id="sort-mobile"
              value={sort}
              onChange={(e) => gantiSort(e.target.value)}
              className="h-11 w-full appearance-none rounded-xl border border-emerald-200 bg-white pl-9 pr-3 text-sm font-semibold text-emerald-950 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
            >
              <option value="newest">{labels.sortNewest}</option>
              <option value="price-asc">{labels.sortPriceAsc}</option>
              <option value="price-desc">{labels.sortPriceDesc}</option>
              <option value="diameter-desc">{labels.sortDiameterDesc}</option>
              <option value="diameter-asc">{labels.sortDiameterAsc}</option>
            </select>
          </div>
        </div>

        {trees.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-emerald-200 bg-emerald-50/40 p-8 text-center">
            <p className="text-sm text-zinc-600">{labels.emptyFiltered}</p>
            <button
              type="button"
              onClick={reset}
              className="mt-4 rounded-full border border-emerald-600 px-5 py-2.5 text-xs font-bold text-emerald-700"
            >
              {labels.resetFilter}
            </button>
          </div>
        ) : (
          <>
            <div className={`mt-5 ${view === "grid" ? "grid grid-cols-2 gap-3" : "space-y-3"}`}>
              {tampil.map((tree, i) =>
                view === "grid" ? (
                  <TreeCard key={`${tree.code}-${i}`} tree={tree} index={i} labels={kartuLabels} locale={locale} />
                ) : (
                  <TreeListItem key={`${tree.code}-${i}`} tree={tree} index={i} labels={listLabels} locale={locale} />
                ),
              )}
            </div>

            {loadingMore && (
              <div className={`mt-3 ${view === "grid" ? "grid grid-cols-2 gap-3" : "space-y-3"}`}>
                {Array.from({ length: 2 }).map((_, i) => (
                  <div key={i} className="h-64 animate-pulse rounded-2xl bg-emerald-50" />
                ))}
              </div>
            )}

            {visible < trees.length && (
              <button
                type="button"
                onClick={muatLagi}
                disabled={loadingMore}
                className="mt-5 w-full rounded-full border border-emerald-600 bg-white py-3 text-sm font-bold text-emerald-700 disabled:opacity-60"
              >
                {loadingMore ? "…" : labels.loadMore}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function buildHref(params: Params, patch: Record<string, string | undefined>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v && !(k in patch)) sp.set(k, v);
  for (const [k, v] of Object.entries(patch)) if (v) sp.set(k, v);
  const s = sp.toString();
  return s ? `/pohon?${s}` : "/pohon";
}
