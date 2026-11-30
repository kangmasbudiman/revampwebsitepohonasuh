"use client";

import { ChevronDown, Info, MapPin, RotateCcw, Ruler, SlidersHorizontal, Tag, TreePine, X } from "lucide-react";
import type { ActiveChip, Rentang } from "./types";

type Props = {
  expanded: boolean;
  onToggle: () => void;
  provinsi: string;
  lokasi: string;
  harga: number;
  diameter: string;
  provinsiList: string[];
  desaList: { slug: string; nama: string; provinsi: string | null }[];
  hargaList: number[];
  rentangDiameter: Rentang[];
  total: number;
  activeCount: number;
  activeChips: ActiveChip[];
  onProvinsi: (v: string) => void;
  onLokasi: (v: string) => void;
  onHarga: (v: number) => void;
  onDiameter: (v: string) => void;
  onReset: () => void;
  onApply: () => void;
  onRemoveChip: (key: string) => void;
  labels: Record<string, string>;
};

const selectCls =
  "h-11 w-full appearance-none rounded-xl border border-zinc-200 bg-white px-3 text-sm text-emerald-950 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 disabled:cursor-not-allowed disabled:bg-zinc-100 disabled:text-zinc-400";
const chipCls = (on: boolean) =>
  `min-h-11 shrink-0 whitespace-nowrap rounded-full px-1.5 text-[10px] font-semibold transition-colors sm:px-4 sm:text-xs ${
    on ? "bg-emerald-700 text-white" : "border border-emerald-300 bg-white text-emerald-700"
  }`;

function Baris({
  icon,
  judul,
  desc,
  kanan,
  children,
  ringkas = false,
}: {
  icon: React.ReactNode;
  judul: string;
  desc: string;
  kanan?: React.ReactNode;
  children?: React.ReactNode;
  ringkas?: boolean;
}) {
  return (
    <div className="border-t border-emerald-50 px-3 py-3.5 first:border-t-0 sm:px-4 sm:py-4">
      <div className="flex items-center gap-2.5 sm:gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 sm:h-10 sm:w-10">
          {icon}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold leading-tight text-emerald-950 sm:text-base">{judul}</p>
          <p className={`mt-0.5 text-[11px] leading-snug text-zinc-500 sm:text-xs ${ringkas ? "hidden sm:block" : ""}`}>{desc}</p>
        </div>
        {kanan && <div className="w-[54%] min-w-0 shrink-0 sm:w-[52%]">{kanan}</div>}
      </div>
      {children && <div className="mt-2.5">{children}</div>}
    </div>
  );
}

export default function FilterPanel({
  expanded,
  onToggle,
  provinsi,
  lokasi,
  harga,
  diameter,
  provinsiList,
  desaList,
  hargaList,
  rentangDiameter,
  total,
  activeCount,
  activeChips,
  onProvinsi,
  onLokasi,
  onHarga,
  onDiameter,
  onReset,
  onApply,
  onRemoveChip,
  labels,
}: Props) {
  const pilihanDesa = provinsi ? desaList.filter((d) => !d.provinsi || d.provinsi === provinsi) : [];

  return (
    <section className="relative z-10 mt-6 overflow-hidden rounded-3xl border border-emerald-100 bg-gradient-to-b from-emerald-50/80 to-white shadow-lg">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        aria-controls="panel-filter-pohon"
        className="flex w-full items-center gap-2.5 px-3 py-3.5 text-left outline-none sm:gap-3 sm:px-4 sm:py-4 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-400"
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-white sm:h-10 sm:w-10">
          <SlidersHorizontal className="h-5 w-5" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className="text-base font-bold text-emerald-950 sm:text-lg">{labels.filterTitle}</span>
            {!expanded && activeCount > 0 && (
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                {labels.filterActive.replaceAll("{n}", String(activeCount))}
              </span>
            )}
          </span>
          <span className="mt-0.5 block text-[10px] text-zinc-500 sm:text-[11px]">{labels.filterBadge}</span>
        </span>
        <ChevronDown
          className={`h-5 w-5 shrink-0 text-emerald-700 transition-transform duration-200 ${
            expanded ? "rotate-180" : ""
          }`}
          aria-hidden
        />
      </button>

      {activeChips.length > 0 && (
        <div className="flex gap-2 overflow-x-auto px-4 pb-3">
          {activeChips.map((c) => (
            <span
              key={c.key}
              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-100 px-3 py-1.5 text-[11px] font-semibold text-emerald-700"
            >
              {c.label}
              <button
                type="button"
                onClick={() => onRemoveChip(c.key)}
                aria-label={`${labels.activeFilter}: ${c.label}`}
                className="rounded-full p-0.5 hover:bg-emerald-200"
              >
                <X className="h-3 w-3" aria-hidden />
              </button>
            </span>
          ))}
        </div>
      )}

      <div
        id="panel-filter-pohon"
        className="overflow-hidden transition-all duration-[250ms] ease-out"
        style={{ maxHeight: expanded ? 1200 : 0, opacity: expanded ? 1 : 0 }}
      >
        <Baris
          icon={<MapPin className="h-5 w-5" />}
          judul={labels.filterProvinsi}
          desc={labels.filterProvinsiHint}
          ringkas
          kanan={
            <>
              <select
                aria-label={labels.filterProvinsi}
                value={provinsi}
                onChange={(e) => onProvinsi(e.target.value)}
                className={selectCls}
              >
                <option value="">{labels.filterPilihProvinsi}</option>
                {provinsiList.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
              <p className="mt-1.5 hidden items-center gap-1 text-[11px] text-zinc-500 sm:inline-flex">
                <Info className="h-3.5 w-3.5" aria-hidden />
                {labels.filterProvinsiCount.replaceAll("{n}", String(provinsiList.length))}
              </p>
            </>
          }
        />

        <Baris
          icon={<TreePine className="h-5 w-5" />}
          judul={labels.filterDesa}
          desc={labels.filterDesaHint}
          ringkas
          kanan={
            <>
              <select
                aria-label={labels.filterDesa}
                value={lokasi}
                disabled={!provinsi}
                onChange={(e) => onLokasi(e.target.value)}
                className={selectCls}
              >
                <option value="">{provinsi ? labels.filterPilihDesa : labels.filterDesaDisabled}</option>
                {pilihanDesa.map((d) => <option key={d.slug} value={d.slug}>{d.nama}</option>)}
              </select>
              <p className="mt-1.5 hidden items-center gap-1 text-[11px] leading-snug text-zinc-500 sm:inline-flex">
                <Info className="h-3.5 w-3.5 shrink-0" aria-hidden />
                {labels.filterDesaHelp}
              </p>
            </>
          }
        />

        <Baris icon={<Tag className="h-5 w-5" />} judul={labels.filterPrice} desc={labels.filterPriceHint}>
          <div className="mt-3 flex flex-nowrap gap-1 sm:gap-2">
            <button type="button" onClick={() => onHarga(0)} className={chipCls(!harga)}>
              <span className="sm:hidden">{labels.allShort}</span>
              <span className="hidden sm:inline">{labels.allPrices}</span>
            </button>
            {hargaList.map((h) => (
              <button key={h} type="button" onClick={() => onHarga(h)} className={chipCls(harga === h)}>
                Rp{h.toLocaleString("id-ID")}
              </button>
            ))}
          </div>
        </Baris>

        <Baris icon={<Ruler className="h-5 w-5" />} judul={labels.filterDiameter} desc={labels.filterDiameterHint}>
          <div className="mt-3 flex flex-nowrap gap-1 sm:gap-2">
            <button type="button" onClick={() => onDiameter("")} className={chipCls(!diameter)}>
              <span className="sm:hidden">{labels.allShort}</span>
              <span className="hidden sm:inline">{labels.allDiameters}</span>
            </button>
            {rentangDiameter.map((r) => (
              <button key={r.v} type="button" onClick={() => onDiameter(r.v)} className={chipCls(diameter === r.v)}>
                {r.label}
              </button>
            ))}
          </div>
        </Baris>

        <div className="grid grid-cols-2 gap-3 border-t border-emerald-50 bg-white p-4">
          <button
            type="button"
            onClick={onReset}
            className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full border border-emerald-600 px-3 py-3 text-xs font-bold text-emerald-700"
          >
            <RotateCcw className="h-4 w-4" aria-hidden /> {labels.resetFilter}
          </button>
          <button
            type="button"
            onClick={onApply}
            className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-emerald-700 px-3 py-3 text-xs font-bold text-white"
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden />
            {labels.showTrees.replaceAll("{n}", String(total))}
          </button>
        </div>
      </div>
    </section>
  );
}
