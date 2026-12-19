import Link from "next/link";
import { ClipboardCheck, Receipt, SearchX } from "lucide-react";
import { apiGet } from "@/lib/api";
import { requireAdminLevel } from "@/lib/guard";
import { rupiah, waktuAudit } from "@/lib/format";
import InvoicePdfButton from "@/components/admin/invoice-pdf-button";

export const metadata = { title: "Admin — Daftar Invoice" };

type Row = {
  id: number;
  invoice: string;
  name: string;
  email: string;
  methode: string;
  price: number;
  jml_pohon: number;
  jml_adopsi: number;
  tanggal: string;
  confirmation: string;
  created_at: string | null;
  mitra_id: number | null;
  mitra_nama: string | null;
  pengajuan_id: number | null;
};

const PER = 25;

function statusBayar(c: string) {
  if (c === "yes") return { label: "Lunas", cls: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300" };
  if (c === "cancel") return { label: "Batal", cls: "bg-zinc-100 text-zinc-600 dark:bg-night-800 dark:text-zinc-400" };
  return { label: "Menunggu", cls: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300" };
}

export default async function AdminInvoiceListPage(props: PageProps<"/admin/invoice">) {
  await requireAdminLevel();
  const sp = await props.searchParams;
  const q = typeof sp?.q === "string" ? sp.q.trim() : "";
  const status = typeof sp?.status === "string" ? sp.status : "";
  const jenis = typeof sp?.jenis === "string" ? sp.jenis : "";
  const page = Math.max(1, Number(sp?.page ?? 1) || 1);

  let rows: Row[] = [];
  let total = 0;
  let menunggu = 0;
  let gagal = false;
  try {
    const p = new URLSearchParams({ page: String(page), per_page: String(PER) });
    if (q) p.set("q", q);
    if (status) p.set("status", status);
    if (jenis) p.set("jenis", jenis);
    const res = await apiGet<{ data?: Row[]; total?: number; pengajuan_menunggu?: number }>(
      `admininvoicelist?${p.toString()}`,
      { "X-Admin-Key": process.env.ADMIN_API_KEY ?? "" },
    );
    rows = Array.isArray(res.data) ? res.data : [];
    total = Number(res.total ?? 0);
    menunggu = Number(res.pengajuan_menunggu ?? 0);
  } catch {
    gagal = true;
  }

  const pages = Math.max(1, Math.ceil(total / PER));
  const buildQuery = (n: number) => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (status) p.set("status", status);
    if (jenis) p.set("jenis", jenis);
    if (n > 1) p.set("page", String(n));
    const s = p.toString();
    return `/admin/invoice${s ? `?${s}` : ""}`;
  };
  const dari = total === 0 ? 0 : (page - 1) * PER + 1;
  const sampai = Math.min(total, page * PER);

  return (
    <main className="w-full px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold pa-hgrad">
            <Receipt className="h-7 w-7 text-emerald-600" aria-hidden /> Daftar Invoice
          </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Semua invoice adopsi (donor & mitra). Buka invoice untuk melihat rincian atau mengajukan penghapusan.
          </p>
        </div>
        <Link
          href="/admin/persetujuan-hapus"
          className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 px-4 py-2 text-sm font-semibold text-emerald-700 hover:bg-emerald-50 dark:border-night-700 dark:text-emerald-300 dark:hover:bg-night-800"
        >
          <ClipboardCheck className="h-4 w-4" aria-hidden /> Persetujuan Hapus
          {menunggu > 0 && <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-bold text-white">{menunggu}</span>}
        </Link>
      </div>

      <form method="get" className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:flex lg:flex-wrap lg:items-center">
        <input
          name="q"
          defaultValue={q}
          placeholder="Cari invoice / nama / kode pohon / sertifikat…"
          className="col-span-2 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500 lg:w-80 dark:border-night-700 dark:bg-night-950 dark:text-zinc-100"
        />
        <select name="status" defaultValue={status} className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm dark:border-night-700 dark:bg-night-950 dark:text-zinc-100">
          <option value="">Semua status</option>
          <option value="lunas">Lunas</option>
          <option value="menunggu">Menunggu</option>
          <option value="batal">Batal</option>
        </select>
        <select name="jenis" defaultValue={jenis} className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm dark:border-night-700 dark:bg-night-950 dark:text-zinc-100">
          <option value="">Donor & mitra</option>
          <option value="mitra">Mitra</option>
          <option value="donor">Donor</option>
        </select>
        <button type="submit" className="col-span-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 sm:col-span-4 lg:col-span-1">
          Filter
        </button>
      </form>

      {gagal ? (
        <p className="mt-6 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">Gagal memuat daftar invoice.</p>
      ) : rows.length === 0 ? (
        <div className="mt-8 flex flex-col items-center gap-2 rounded-2xl border border-dashed border-emerald-200 px-6 py-14 text-center dark:border-night-700">
          <SearchX className="h-10 w-10 text-emerald-300" aria-hidden />
          <p className="text-sm text-zinc-500">Tidak ada invoice yang cocok.</p>
        </div>
      ) : (
        <>
          <div className="mt-5 hidden overflow-x-auto rounded-2xl border border-emerald-100 pa-card shadow-sm lg:block dark:border-night-700">
            <table className="w-full text-left text-sm">
              <thead className="pa-thead border-b border-emerald-100 text-xs uppercase tracking-wide dark:border-night-700">
                <tr>
                  <th className="px-4 py-3">Invoice</th>
                  <th className="px-4 py-3">Pemesan</th>
                  <th className="px-4 py-3">Tanggal</th>
                  <th className="px-4 py-3 text-center">Pohon</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-emerald-50 dark:divide-night-800">
                {rows.map((r) => {
                  const st = statusBayar(r.confirmation);
                  return (
                    <tr key={r.id} className="hover:bg-emerald-50/50 dark:hover:bg-night-800/40">
                      <td className="px-4 py-3 font-mono text-xs font-semibold">{r.invoice}</td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-zinc-800 dark:text-zinc-100">
                          {r.mitra_nama ?? r.name}
                          {r.methode === "Mitra" && <span className="ml-2 rounded-full bg-teal-100 px-2 py-0.5 text-[10px] font-semibold text-teal-800">Mitra</span>}
                        </div>
                        <div className="text-xs text-zinc-500">{r.email}</div>
                      </td>
                      <td className="px-4 py-3 text-xs text-zinc-500 whitespace-nowrap">{waktuAudit(r.created_at ?? r.tanggal)}</td>
                      <td className="px-4 py-3 text-center">{r.jml_adopsi}</td>
                      <td className="px-4 py-3 text-right font-semibold">{rupiah(Number(r.price) || 0)}</td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${st.cls}`}>{st.label}</span>
                        {r.pengajuan_id && <span className="ml-1 rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-700">Diajukan hapus</span>}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-start justify-end gap-2">
                          {r.confirmation !== "cancel" && <InvoicePdfButton invoice={r.invoice} lunas={r.confirmation === "yes"} />}
                          <Link href={`/admin/invoice/${encodeURIComponent(r.invoice.replace(/^#/, ""))}`} className="rounded-lg border border-emerald-200 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 dark:border-night-700 dark:text-emerald-300">
                            Detail
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:hidden">
            {rows.map((r) => {
              const st = statusBayar(r.confirmation);
              return (
                <div key={r.id} className="rounded-2xl border border-emerald-100 pa-card p-4 shadow-sm dark:border-night-700">
                <Link href={`/admin/invoice/${encodeURIComponent(r.invoice.replace(/^#/, ""))}`} className="block">
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-mono text-xs font-semibold">{r.invoice}</span>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${st.cls}`}>{st.label}</span>
                  </div>
                  <p className="mt-2 font-medium text-zinc-800 dark:text-zinc-100">
                    {r.mitra_nama ?? r.name}
                    {r.methode === "Mitra" && <span className="ml-2 rounded-full bg-teal-100 px-2 py-0.5 text-[10px] font-semibold text-teal-800">Mitra</span>}
                  </p>
                  <p className="text-xs text-zinc-500">{waktuAudit(r.created_at ?? r.tanggal)} · {r.jml_adopsi} pohon</p>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="font-semibold text-emerald-700">{rupiah(Number(r.price) || 0)}</span>
                    {r.pengajuan_id && <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-700">Diajukan hapus</span>}
                  </div>
                </Link>
                <div className="mt-3 flex items-start justify-end gap-2 border-t border-emerald-50 pt-3 dark:border-night-800">
                  {r.confirmation !== "cancel" && <InvoicePdfButton invoice={r.invoice} lunas={r.confirmation === "yes"} />}
                  <Link href={`/admin/invoice/${encodeURIComponent(r.invoice.replace(/^#/, ""))}`} className="rounded-lg border border-emerald-200 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 dark:border-night-700 dark:text-emerald-300">
                    Detail
                  </Link>
                </div>
                </div>
              );
            })}
          </div>

          <nav className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500">
            <span>Menampilkan {dari}–{sampai} dari {total} invoice</span>
            <div className="flex gap-2">
              {page > 1 && <Link href={buildQuery(page - 1)} className="rounded-xl border border-emerald-200 px-3 py-2 font-semibold text-emerald-700">Sebelumnya</Link>}
              <span className="rounded-xl bg-emerald-50 px-3 py-2 font-semibold text-emerald-800 dark:bg-night-800 dark:text-emerald-300">{page} / {pages}</span>
              {page < pages && <Link href={buildQuery(page + 1)} className="rounded-xl border border-emerald-200 px-3 py-2 font-semibold text-emerald-700">Berikutnya</Link>}
            </div>
          </nav>
        </>
      )}
    </main>
  );
}
