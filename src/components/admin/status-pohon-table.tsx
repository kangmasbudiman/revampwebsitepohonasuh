"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Download, RotateCcw, Search } from "lucide-react";
import { NAMA_BULAN, URUT_STATUS_POHON, tanggalAktivitas, type PohonStatus } from "@/lib/status-pohon";
import { rupiah, tampilanStatusTree, tanggal } from "@/lib/format";
import StatusBadge from "@/components/status-badge";
import RowsPerPage from "@/components/admin/rows-per-page";

type Jumlah = { semua: number; diadopsi: number; tersedia: number; dipesan: number };

const TAB = [
  { v: "", l: "Semua", k: "semua", aktif: "bg-emerald-700 text-white" },
  { v: "diadopsi", l: "Diadopsi", k: "diadopsi", aktif: "bg-zinc-700 text-white" },
  { v: "tersedia", l: "Tersedia", k: "tersedia", aktif: "bg-emerald-600 text-white" },
  { v: "dipesan", l: "Dipesan", k: "dipesan", aktif: "bg-amber-500 text-white" },
] as const;

const selectClass =
  "rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-emerald-500 dark:border-night-700 dark:bg-night-950 dark:text-zinc-100";

// Tabel Status Pohon — paginasi & filter server-side lewat query URL.
export default function StatusPohonTable({
  rows,
  total,
  page,
  perPage,
  status,
  provinsi,
  desa,
  tahun,
  q,
  urut,
  bulan,
  pemilik,
  harga,
  hargaOpsi,
  provinsiOpsi,
  lokasiOpsi,
  tahunOpsi,
  keterangan,
  jumlah,
}: {
  rows: PohonStatus[];
  total: number;
  page: number;
  perPage: number;
  status: string;
  provinsi: string;
  desa: string;
  tahun: string;
  q: string;
  urut: string;
  bulan: string;
  pemilik: string;
  harga: string;
  hargaOpsi: number[];
  provinsiOpsi: string[];
  lokasiOpsi: { value: string; label: string; provinsi: string }[];
  tahunOpsi: string[];
  keterangan: string;
  jumlah: Jumlah;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const [qKetik, setQKetik] = useState(q);

  const ubah = useCallback(
    (patch: Record<string, string | null>) => {
      const p = new URLSearchParams(sp.toString());
      for (const [k, v] of Object.entries(patch)) {
        if (v === null || v === "") p.delete(k);
        else p.set(k, v);
      }
      router.push(`${pathname}?${p.toString()}`, { scroll: false });
    },
    [sp, router, pathname],
  );

  useEffect(() => {
    const t = setTimeout(() => {
      if (qKetik !== q) ubah({ q: qKetik || null, page: null });
    }, 400);
    return () => clearTimeout(t);
  }, [qKetik, q, ubah]);

  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const adaFilter =
    q !== "" ||
    desa !== "" ||
    status !== "" ||
    provinsi !== "" ||
    tahun !== "" ||
    bulan !== "" ||
    pemilik !== "" ||
    harga !== "" ||
    urut !== "terbaru";
  const provinsiGrup = [...new Set(lokasiOpsi.map((l) => l.provinsi))];
  const csvHref = `/api/admin/status-pohon-csv?${new URLSearchParams(
    Object.entries({ q, provinsi, desa, tahun, bulan, status, pemilik, harga, urut: urut === "terbaru" ? "" : urut }).filter(([, v]) => v !== ""),
  ).toString()}`;

  return (
    <>
      {/* Kartu status = filter cepat */}
      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4" role="group" aria-label="Filter status pohon">
        {TAB.map((t) => {
          const aktif = status === t.v;
          const n = jumlah[t.k];
          return (
            <button
              key={t.k}
              type="button"
              aria-pressed={aktif}
              data-testid={`tab-status-${t.k}`}
              onClick={() => ubah({ status: t.v || null, page: null })}
              className={`rounded-2xl border px-4 py-3 text-left shadow-sm transition-colors ${
                aktif
                  ? `${t.aktif} border-transparent`
                  : "border-emerald-100 pa-card hover:border-emerald-300 dark:border-night-700"
              }`}
            >
              <span className={`text-xs font-semibold ${aktif ? "text-white/85" : "text-zinc-500 dark:text-zinc-400"}`}>
                {t.l}
                {keterangan ? ` · ${keterangan}` : ""}
              </span>
              <span className="mt-1 block text-2xl font-bold tabular-nums">
                {n.toLocaleString("id-ID")}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-6 overflow-hidden rounded-2xl border border-emerald-100 pa-card shadow-sm dark:border-night-700">
        <div className="flex flex-wrap items-center gap-3 border-b border-emerald-100 px-4 py-3 dark:border-night-700">
          <div className="relative">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-zinc-400" />
            <input
              value={qKetik}
              onChange={(e) => setQKetik(e.target.value)}
              aria-label="Cari pohon"
              placeholder="Cari kode / nama pohon / pengasuh…"
              className="w-64 rounded-xl border border-zinc-200 bg-white py-2 pr-3 pl-9 text-sm text-zinc-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 dark:border-night-700 dark:bg-night-950 dark:text-zinc-100 dark:focus:border-emerald-400 dark:focus:ring-emerald-900/40"
            />
          </div>
          <select
            value={provinsi || "semua"}
            onChange={(e) =>
              ubah({ provinsi: e.target.value === "semua" ? null : e.target.value, desa: null, page: null })
            }
            aria-label="Filter provinsi"
            className={selectClass}
          >
            <option value="semua">Semua provinsi</option>
            {provinsiOpsi.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
          <select
            value={desa || "semua"}
            onChange={(e) => ubah({ desa: e.target.value === "semua" ? null : e.target.value, page: null })}
            aria-label="Filter lokasi"
            className={selectClass}
          >
            <option value="semua">Semua lokasi</option>
            {provinsiGrup.map((p) => (
              <optgroup key={p} label={p}>
                {lokasiOpsi
                  .filter((l) => l.provinsi === p)
                  .map((l) => (
                    <option key={l.value} value={l.value}>
                      {l.label}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
          <select
            value={status || "semua"}
            onChange={(e) => ubah({ status: e.target.value === "semua" ? null : e.target.value, page: null })}
            aria-label="Filter status"
            className={selectClass}
          >
            <option value="semua">Semua status</option>
            <option value="diadopsi">Diadopsi</option>
            <option value="tersedia">Tersedia</option>
            <option value="dipesan">Dipesan</option>
          </select>
          <select
            value={tahun || "semua"}
            onChange={(e) =>
              ubah({ tahun: e.target.value === "semua" ? null : e.target.value, bulan: null, page: null })
            }
            aria-label="Filter tahun adopsi/pesan"
            title="Tahun adopsi (dari riwayat adopsi, termasuk adopsi lama yang sudah berakhir) / tahun pesan (pohon dipesan)"
            className={selectClass}
          >
            <option value="semua">Semua tahun</option>
            {tahunOpsi.map((y) => (
              <option key={y} value={y}>
                Tahun {y}
              </option>
            ))}
          </select>
          <select
            value={bulan || "semua"}
            disabled={!tahun}
            onChange={(e) => ubah({ bulan: e.target.value === "semua" ? null : e.target.value, page: null })}
            aria-label="Filter bulan adopsi/pesan"
            title={tahun ? "Bulan adopsi / pesan" : "Pilih tahun dulu untuk memfilter per bulan"}
            className={`${selectClass} disabled:opacity-50`}
          >
            <option value="semua">Semua bulan</option>
            {NAMA_BULAN.map((b, i) => (
              <option key={b} value={String(i + 1).padStart(2, "0")}>
                {b}
              </option>
            ))}
          </select>
          <select
            value={pemilik || "semua"}
            onChange={(e) => ubah({ pemilik: e.target.value === "semua" ? null : e.target.value, page: null })}
            aria-label="Filter pemilik"
            className={selectClass}
          >
            <option value="semua">Mitra & individu</option>
            <option value="mitra">Mitra</option>
            <option value="individu">Individu</option>
          </select>
          <select
            value={harga || "semua"}
            onChange={(e) => ubah({ harga: e.target.value === "semua" ? null : e.target.value, page: null })}
            aria-label="Filter harga"
            className={selectClass}
          >
            <option value="semua">Semua harga</option>
            {hargaOpsi.map((h) => (
              <option key={h} value={String(h)}>
                {rupiah(h)}
              </option>
            ))}
          </select>
          <select
            value={urut}
            onChange={(e) => ubah({ urut: e.target.value === "terbaru" ? null : e.target.value, page: null })}
            aria-label="Urutkan"
            className={selectClass}
          >
            {Object.entries(URUT_STATUS_POHON).map(([v, l]) => (
              <option key={v} value={v}>
                Urut: {l}
              </option>
            ))}
          </select>
          {adaFilter && (
            <button
              type="button"
              onClick={() => {
                setQKetik("");
                ubah({
                  q: null,
                  provinsi: null,
                  desa: null,
                  tahun: null,
                  bulan: null,
                  status: null,
                  pemilik: null,
                  harga: null,
                  urut: null,
                  page: null,
                });
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 px-3 py-2 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-100 dark:border-night-700 dark:text-zinc-300 dark:hover:bg-night-800"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          )}
          <span className="ml-auto text-xs text-zinc-500 dark:text-zinc-400" data-testid="jml-status-pohon">
            {total.toLocaleString("id-ID")} pohon
          </span>
          <a
            href={csvHref}
            download
            title={`Unduh ${total.toLocaleString("id-ID")} pohon sesuai filter ke CSV`}
            aria-disabled={total === 0}
            className={`inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-50 dark:border-night-700 dark:text-emerald-300 dark:hover:bg-night-800 ${
              total === 0 ? "pointer-events-none opacity-50" : ""
            }`}
          >
            <Download className="h-3.5 w-3.5" /> Ekspor CSV
          </a>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="pa-thead border-b border-emerald-100 dark:border-night-700">
              <tr>
                <th className="px-4 py-3 font-semibold">No</th>
                <th className="px-4 py-3 font-semibold">Kode</th>
                <th className="px-4 py-3 font-semibold">Pohon</th>
                <th className="px-4 py-3 font-semibold">Lokasi</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 text-right font-semibold">Harga</th>
                <th className="px-4 py-3 font-semibold">Pengasuh / Pemesan</th>
                <th className="px-4 py-3 font-semibold">Tanggal</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-zinc-500 dark:text-zinc-400">
                    Tidak ada pohon yang cocok dengan filter.
                  </td>
                </tr>
              ) : (
                rows.map((t, i) => {
                  // Filter tahun: baris = adopsi di tahun itu; status kini ditulis kecil bila berbeda.
                  const st = t.statusSekarang ? tampilanStatusTree({ status: "ADOPTED" }) : tampilanStatusTree(t);
                  const kini = t.statusSekarang ? tampilanStatusTree({ ...t, status: t.statusSekarang }) : null;
                  const orang =
                    t.status === "ADOPTED" ? t.pengasuh : t.reservedName || (t.status === "RESERVED" ? t.pengasuh : "");
                  const tglAkt = tanggalAktivitas(t);
                  const tgl = !tglAkt
                    ? ""
                    : t.status === "ADOPTED" && tglAkt === t.tglAdopsi
                      ? `Diadopsi ${tanggal(tglAkt)}`
                      : `Dipesan ${tanggal(tglAkt)}`;
                  return (
                    <tr
                      key={t.id}
                      className="border-b border-emerald-50 last:border-0 hover:bg-emerald-50/40 dark:border-night-800 dark:hover:bg-night-900/60"
                    >
                      <td className="px-4 py-3 text-zinc-500 tabular-nums">{(page - 1) * perPage + i + 1}</td>
                      <td className="px-4 py-3">
                        <Link
                          href={`/admin/pohon/${encodeURIComponent(t.code)}`}
                          className="font-mono text-xs font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
                        >
                          {t.code}
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-emerald-950 dark:text-emerald-50">{t.localName || "—"}</p>
                        <p className="text-xs text-zinc-500 italic dark:text-zinc-400">{t.species || "—"}</p>
                      </td>
                      <td className="px-4 py-3">
                        {t.lokasi}
                        <span className="block text-xs text-zinc-400">{t.provinsi}</span>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge label={st.label} className={st.className} />
                        {kini && kini.statusKey !== "ADOPTED" && (
                          <span className="mt-1 block text-[11px] text-zinc-500 dark:text-zinc-400">
                            Sekarang: {kini.label}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">{rupiah(t.priceIdr)}</td>
                      <td className="px-4 py-3">{orang && orang !== "-" && orang !== "0" ? orang : "—"}</td>
                      <td className="px-4 py-3 text-xs text-zinc-500 dark:text-zinc-400">{tgl || "—"}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-emerald-100 px-4 py-3 dark:border-night-700">
          <RowsPerPage value={perPage} onChange={(n) => ubah({ per: String(n), page: null })} />
          <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => ubah({ page: String(page - 1) })}
              aria-label="Halaman sebelumnya"
              className="rounded-lg border border-emerald-200 p-1.5 disabled:opacity-40 dark:border-night-700"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            Halaman {Math.min(page, totalPages)} dari {totalPages}
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => ubah({ page: String(page + 1) })}
              aria-label="Halaman berikutnya"
              className="rounded-lg border border-emerald-200 p-1.5 disabled:opacity-40 dark:border-night-700"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
