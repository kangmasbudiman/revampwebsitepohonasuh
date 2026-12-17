import Link from "next/link";
import { ChevronLeft, ChevronRight, Download, Search, SearchX } from "lucide-react";
import { certUrl } from "@/lib/api";
import { namaDesa } from "@/lib/format";
import EditPengadopsiButton from "@/components/mitra/edit-pengadopsi-button";
import AutoSubmitSelect from "@/components/mitra/auto-submit-select";

export type AdopsiRow = Record<string, unknown>;
type GroupedAdopsi = {
  key: string;
  ids: number[];
  idpohon: string[];
  nama: string;
  email: string;
  terkunci: boolean;
  desa: string;
  tglAdopt: string;
  certnum: string;
  programId: number | null;
};

const PER_PAGE_PILIHAN = [10, 25, 50, 100];
const STATUS_PILIHAN = [
  { value: "semua", label: "Semua" },
  { value: "terbit", label: "Sudah terbit" },
  { value: "belum", label: "Belum terbit" },
] as const;

const fieldCls =
  "h-10 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm text-zinc-800 outline-none focus:border-emerald-500 dark:border-night-700 dark:bg-night-950 dark:text-zinc-100";

function str(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v ?? "").trim();
}

type Props = {
  adopsi: AdopsiRow[];
  namaProgram: Map<number, string>;
  gagalMuat: boolean;
  searchParams: Record<string, string | string[] | undefined>;
};

// Tabel Sertifikat Mitra (filter + pagination di sisi server).
export default function SertifikatMitraView({ adopsi, namaProgram, gagalMuat, searchParams: sp }: Props) {
  const q = str(sp.q);
  const status = STATUS_PILIHAN.some((s) => s.value === str(sp.status)) ? str(sp.status) : "semua";
  const desaFilter = str(sp.desa);
  const programFilter = Number(str(sp.program)) || 0;
  const perPage = PER_PAGE_PILIHAN.includes(Number(str(sp.per))) ? Number(str(sp.per)) : 10;

  // Satu sertifikat (certnum) bisa mencakup beberapa pohon milik pengadopsi
  // yang sama → digabung jadi satu baris, ID pohonnya dirangkum.
  const groups = new Map<string, GroupedAdopsi>();
  for (const r of adopsi) {
    const certnum = String(r.certnum ?? "").trim();
    // Nama di sertifikat: nama_sertifikat (revisi setelah tagging) menang.
    const nama = String(r.nama_sertifikat || r.nama || "—");
    const email = String(r.email ?? "").trim();
    const id = Number(r.id);
    const desa = String(r.desa ?? "");
    const tglAdopt = String(r.tgl_adopt ?? "—");
    const programId = Number(r.program_id) || null;
    const key = certnum || `belum:${nama}|${desa}|${tglAdopt}`;
    const idpohon = String(r.idpohon ?? "").trim();

    const g = groups.get(key) ?? { key, ids: [], idpohon: [], nama, email, terkunci: false, desa, tglAdopt, certnum, programId };
    if (idpohon) g.idpohon.push(idpohon);
    if (Number.isInteger(id) && id > 0) g.ids.push(id);
    if (Number(r.proses) >= 2) g.terkunci = true;
    if (!g.email && email) g.email = email;
    if (!g.programId && programId) g.programId = programId;
    groups.set(key, g);
  }
  const semua = Array.from(groups.values());

  // Opsi filter dari data yang ada.
  const desaOpsi = Array.from(new Set(semua.map((g) => g.desa).filter(Boolean))).sort((a, b) =>
    namaDesa(a).localeCompare(namaDesa(b), "id"),
  );
  const programOpsi = Array.from(new Set(semua.map((g) => g.programId).filter((v): v is number => !!v))).map((id) => ({
    id,
    nama: namaProgram.get(id) ?? `Program #${id}`,
  }));

  const qLower = q.toLowerCase();
  const tersaring = semua.filter((g) => {
    if (status === "terbit" && !g.certnum) return false;
    if (status === "belum" && g.certnum) return false;
    if (desaFilter && g.desa !== desaFilter) return false;
    if (programFilter && g.programId !== programFilter) return false;
    if (qLower) {
      const teks = [g.nama, g.email, g.certnum, ...g.idpohon].join(" ").toLowerCase();
      if (!teks.includes(qLower)) return false;
    }
    return true;
  });

  const jumlahTerbit = semua.filter((g) => g.certnum).length;
  const total = tersaring.length;
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const page = Math.min(totalPages, Math.max(1, Number(str(sp.page)) || 1));
  const rows = tersaring.slice((page - 1) * perPage, page * perPage);
  const shownFrom = total === 0 ? 0 : (page - 1) * perPage + 1;
  const shownTo = Math.min(total, page * perPage);
  const adaFilter = !!(q || status !== "semua" || desaFilter || programFilter);

  const buildQuery = (over: Record<string, string | number>) => {
    const params = new URLSearchParams();
    const nilai: Record<string, string | number> = {
      q,
      status: status === "semua" ? "" : status,
      desa: desaFilter,
      program: programFilter || "",
      per: perPage === 10 ? "" : perPage,
      page,
      ...over,
    };
    for (const [k, v] of Object.entries(nilai)) {
      if (v !== "" && v !== 0 && !(k === "page" && Number(v) === 1)) params.set(k, String(v));
    }
    const s = params.toString();
    return `/mitra/sertifikat${s ? `?${s}` : ""}`;
  };

  // Nomor halaman ringkas: 1 … (p-1) p (p+1) … N
  const nomorHalaman: (number | "…")[] = [];
  for (let i = 1; i <= totalPages; i++) {
    if (i === 1 || i === totalPages || Math.abs(i - page) <= 1) nomorHalaman.push(i);
    else if (nomorHalaman[nomorHalaman.length - 1] !== "…") nomorHalaman.push("…");
  }

  return (
    <main className="mx-auto w-full px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <h1 className="text-2xl font-bold text-emerald-950 dark:text-white">Sertifikat Mitra</h1>
      <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
        Daftar adopsi mitra Anda beserta sertifikat yang sudah terbit. Klik Edit untuk memperbaiki nama atau email
        pengadopsi.
      </p>

      {/* Ringkasan */}
      <div className="mt-4 flex flex-wrap gap-2 text-xs">
        <span className="rounded-full bg-emerald-50 px-3 py-1.5 font-semibold text-emerald-800 dark:bg-night-800 dark:text-emerald-200">
          {semua.length.toLocaleString("id-ID")} sertifikat
        </span>
        <span className="rounded-full bg-emerald-50 px-3 py-1.5 font-semibold text-emerald-800 dark:bg-night-800 dark:text-emerald-200">
          {jumlahTerbit.toLocaleString("id-ID")} sudah terbit
        </span>
        {semua.length - jumlahTerbit > 0 && (
          <span className="rounded-full bg-amber-50 px-3 py-1.5 font-semibold text-amber-800 dark:bg-amber-500/10 dark:text-amber-200">
            {(semua.length - jumlahTerbit).toLocaleString("id-ID")} belum terbit
          </span>
        )}
      </div>

      {/* Filter */}
      <form
        method="get"
        className="mt-4 grid grid-cols-2 gap-2 rounded-2xl border border-emerald-100 pa-card p-3 shadow-sm sm:grid-cols-4 xl:grid-cols-[minmax(0,2fr)_repeat(4,minmax(0,1fr))_auto] dark:border-night-700"
      >
        <label className="relative col-span-2 sm:col-span-4 xl:col-span-1">
          <span className="sr-only">Cari</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" aria-hidden />
          <input name="q" defaultValue={q} placeholder="Cari nama, email, ID pohon, certnum…" className={`${fieldCls} pl-9`} />
        </label>
        <label>
          <span className="sr-only">Status sertifikat</span>
          <AutoSubmitSelect name="status" defaultValue={status} className={fieldCls}>
            {STATUS_PILIHAN.map((s) => (
              <option key={s.value} value={s.value}>{s.value === "semua" ? "Semua status" : s.label}</option>
            ))}
          </AutoSubmitSelect>
        </label>
        <label>
          <span className="sr-only">Lokasi</span>
          <AutoSubmitSelect name="desa" defaultValue={desaFilter} className={fieldCls}>
            <option value="">Semua lokasi</option>
            {desaOpsi.map((d) => (
              <option key={d} value={d}>{namaDesa(d)}</option>
            ))}
          </AutoSubmitSelect>
        </label>
        <label>
          <span className="sr-only">Program</span>
          <AutoSubmitSelect name="program" defaultValue={programFilter ? String(programFilter) : ""} className={fieldCls}>
            <option value="">Semua program</option>
            {programOpsi.map((p) => (
              <option key={p.id} value={p.id}>{p.nama}</option>
            ))}
          </AutoSubmitSelect>
        </label>
        <label>
          <span className="sr-only">Baris per halaman</span>
          <AutoSubmitSelect name="per" defaultValue={String(perPage)} className={fieldCls}>
            {PER_PAGE_PILIHAN.map((n) => (
              <option key={n} value={n}>{n} / halaman</option>
            ))}
          </AutoSubmitSelect>
        </label>
        <div className="col-span-2 flex gap-2 sm:col-span-4 xl:col-span-1">
          <button type="submit" className="h-10 flex-1 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700 xl:flex-none">
            Cari
          </button>
          {adaFilter && (
            <Link href="/mitra/sertifikat" className="inline-flex h-10 flex-1 items-center justify-center rounded-xl border border-zinc-200 px-4 text-sm font-semibold text-zinc-600 hover:bg-zinc-50 xl:flex-none dark:border-night-700 dark:text-zinc-300 dark:hover:bg-night-800">
              Reset
            </Link>
          )}
        </div>
      </form>

      {gagalMuat ? (
        <p className="mt-6 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600 dark:bg-red-500/10 dark:text-red-300">Gagal memuat data sertifikat. Coba muat ulang halaman.</p>
      ) : rows.length === 0 ? (
        <div className="mt-6 flex flex-col items-center gap-2 rounded-2xl border border-dashed border-emerald-200 px-6 py-12 text-center dark:border-night-700">
          <SearchX className="h-9 w-9 text-emerald-300" aria-hidden />
          <p className="text-sm font-semibold text-emerald-900 dark:text-emerald-200">
            {adaFilter ? "Tidak ada sertifikat yang cocok dengan filter." : "Belum ada adopsi mitra."}
          </p>
          {adaFilter && (
            <Link href="/mitra/sertifikat" className="text-xs font-semibold text-emerald-700 underline dark:text-emerald-300">Hapus filter</Link>
          )}
        </div>
      ) : (
        <>
          {/* Tabel — layar lebar */}
          <div className="mt-4 hidden overflow-x-auto rounded-2xl border border-emerald-100 pa-card shadow-sm xl:block dark:border-night-700">
            <table className="w-full text-left text-sm">
              <thead className="pa-thead border-b border-emerald-100 dark:border-night-700">
                <tr>
                  <th className="w-12 px-3 py-3 font-semibold">No</th>
                  <th className="px-3 py-3 font-semibold">ID Pohon</th>
                  <th className="px-3 py-3 font-semibold">Pengadopsi</th>
                  <th className="px-3 py-3 font-semibold">Lokasi</th>
                  <th className="whitespace-nowrap px-3 py-3 font-semibold">Tgl Adopt</th>
                  <th className="px-3 py-3 font-semibold">Certnum</th>
                  <th className="px-3 py-3 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-emerald-50 dark:divide-night-800">
                {rows.map((r, i) => (
                  <tr key={r.key} className="hover:bg-emerald-50/40 dark:hover:bg-night-800/40">
                    <td className="px-3 py-3 align-top text-xs text-zinc-400">{shownFrom + i}</td>
                    <td className="px-3 py-3 align-top">
                      <div className="max-w-[14rem] font-mono text-xs text-zinc-800 dark:text-zinc-200">
                        {r.idpohon.length ? r.idpohon.join(", ") : "—"}
                      </div>
                      {r.idpohon.length > 1 && (
                        <div className="mt-1 text-[10px] font-medium uppercase tracking-wide text-emerald-600 dark:text-emerald-400">
                          {r.idpohon.length} pohon
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-3 align-top">
                      <div className="font-medium text-zinc-800 dark:text-zinc-100">{r.nama}</div>
                      {r.email && <div className="mt-0.5 break-all text-xs text-zinc-500 dark:text-zinc-400">{r.email}</div>}
                      {r.programId && namaProgram.get(r.programId) && (
                        <div className="mt-0.5 text-[11px] text-emerald-700 dark:text-emerald-400">{namaProgram.get(r.programId)}</div>
                      )}
                    </td>
                    <td className="px-3 py-3 align-top text-zinc-500">{namaDesa(r.desa)}</td>
                    <td className="whitespace-nowrap px-3 py-3 align-top text-zinc-500">{r.tglAdopt}</td>
                    <td className="whitespace-nowrap px-3 py-3 align-top font-mono text-xs">{r.certnum || <span className="text-zinc-400">Belum terbit</span>}</td>
                    <td className="px-3 py-3 text-right align-top">
                      <div className="flex flex-nowrap justify-end gap-1.5">
                        <EditPengadopsiButton ids={r.ids} idpohon={r.idpohon} nama={r.nama} email={r.email} certnum={r.certnum} terkunci={r.terkunci} />
                        {r.certnum && (
                          <>
                            <Link
                              href={certUrl(r.certnum)}
                              target="_blank"
                              className="whitespace-nowrap rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                            >
                              Lihat
                            </Link>
                            <a
                              href={`${certUrl(r.certnum)}?autoprint=1`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 dark:border-night-700 dark:text-emerald-300 dark:hover:bg-night-800"
                              title="Cetak / simpan sebagai PDF"
                            >
                              <Download className="h-3.5 w-3.5" aria-hidden /> PDF
                            </a>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Kartu — ponsel & tablet */}
          <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:hidden">
            {rows.map((r, i) => (
              <div key={r.key} className="flex flex-col rounded-2xl border border-emerald-100 bg-white p-4 shadow-sm pa-card dark:border-night-700">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[10px] text-zinc-400">#{shownFrom + i}</p>
                    <p className="truncate font-semibold text-zinc-900 dark:text-zinc-100" title={r.nama}>{r.nama}</p>
                    {r.email && <p className="break-all text-xs text-zinc-500 dark:text-zinc-400">{r.email}</p>}
                    {r.programId && namaProgram.get(r.programId) && (
                      <p className="mt-0.5 text-[11px] text-emerald-700 dark:text-emerald-400">{namaProgram.get(r.programId)}</p>
                    )}
                  </div>
                  {r.idpohon.length > 1 && (
                    <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                      {r.idpohon.length} pohon
                    </span>
                  )}
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
                  {[
                    ["ID Pohon", r.idpohon.length ? r.idpohon.join(", ") : "—"],
                    ["Lokasi", namaDesa(r.desa) || "—"],
                    ["Tgl Adopt", r.tglAdopt],
                    ["Certnum", r.certnum || "Belum terbit"],
                  ].map(([label, nilai]) => (
                    <div key={label} className="min-w-0">
                      <dt className="text-[10px] uppercase tracking-wide text-zinc-400 dark:text-zinc-500">{label}</dt>
                      <dd className="mt-0.5 break-words font-medium text-zinc-800 dark:text-zinc-200">{nilai}</dd>
                    </div>
                  ))}
                </dl>
                <div className="mt-auto flex flex-wrap gap-2 pt-4">
                  <EditPengadopsiButton
                    ids={r.ids}
                    idpohon={r.idpohon}
                    nama={r.nama}
                    email={r.email}
                    certnum={r.certnum}
                    terkunci={r.terkunci}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-amber-200 px-3 py-2 text-xs font-semibold text-amber-700 hover:bg-amber-50 dark:border-amber-500/30 dark:text-amber-300 dark:hover:bg-amber-500/10"
                  />
                  {r.certnum && (
                    <>
                      <Link
                        href={certUrl(r.certnum)}
                        target="_blank"
                        className="flex-1 rounded-lg bg-emerald-600 px-3 py-2 text-center text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        Lihat
                      </Link>
                      <a
                        href={`${certUrl(r.certnum)}?autoprint=1`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 dark:border-night-700 dark:text-emerald-300 dark:hover:bg-night-800"
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden /> PDF
                      </a>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Pagination */}
          <nav aria-label="Halaman" className="mt-4 flex flex-col items-center justify-between gap-3 text-xs text-zinc-500 sm:flex-row dark:text-zinc-400">
            <p>
              Menampilkan{" "}
              <span className="font-semibold text-zinc-700 dark:text-zinc-200">
                {shownFrom.toLocaleString("id-ID")}–{shownTo.toLocaleString("id-ID")}
              </span>{" "}
              dari {total.toLocaleString("id-ID")} sertifikat
            </p>
            {totalPages > 1 && (
              <div className="flex flex-wrap items-center justify-center gap-1">
                {page > 1 ? (
                  <Link href={buildQuery({ page: page - 1 })} aria-label="Halaman sebelumnya" className="inline-flex h-9 items-center gap-1 rounded-xl border border-emerald-200 px-2.5 font-semibold text-emerald-800 hover:bg-emerald-50 dark:border-night-700 dark:text-emerald-300 dark:hover:bg-night-800">
                    <ChevronLeft className="h-4 w-4" aria-hidden /> <span className="hidden sm:inline">Sebelumnya</span>
                  </Link>
                ) : null}
                {nomorHalaman.map((n, i) =>
                  n === "…" ? (
                    <span key={`e${i}`} className="px-1.5">…</span>
                  ) : (
                    <Link
                      key={n}
                      href={buildQuery({ page: n })}
                      aria-current={n === page ? "page" : undefined}
                      className={`inline-flex h-9 min-w-9 items-center justify-center rounded-xl px-2.5 font-semibold ${
                        n === page
                          ? "bg-emerald-600 text-white"
                          : "border border-emerald-200 text-emerald-800 hover:bg-emerald-50 dark:border-night-700 dark:text-emerald-300 dark:hover:bg-night-800"
                      }`}
                    >
                      {n}
                    </Link>
                  ),
                )}
                {page < totalPages ? (
                  <Link href={buildQuery({ page: page + 1 })} aria-label="Halaman berikutnya" className="inline-flex h-9 items-center gap-1 rounded-xl border border-emerald-200 px-2.5 font-semibold text-emerald-800 hover:bg-emerald-50 dark:border-night-700 dark:text-emerald-300 dark:hover:bg-night-800">
                    <span className="hidden sm:inline">Berikutnya</span> <ChevronRight className="h-4 w-4" aria-hidden />
                  </Link>
                ) : null}
              </div>
            )}
          </nav>
        </>
      )}
    </main>
  );
}
