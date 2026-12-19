import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, ArrowLeft, ClipboardCheck, Trash2 } from "lucide-react";
import { apiGet } from "@/lib/api";
import { requireAdminLevel } from "@/lib/guard";
import { namaDesa, rupiah, waktuAudit } from "@/lib/format";
import { ajukanHapusInvoice, batalkanPengajuanHapus } from "@/lib/actions/hapus-invoice";
import SuccessPopup from "@/components/admin/success-popup";
import ConfirmSubmit from "@/components/admin/confirm-submit";
import InvoicePdfButton from "@/components/admin/invoice-pdf-button";
import { STATUS_PENGAJUAN } from "@/lib/status-pengajuan";

export const metadata = { title: "Admin — Detail Invoice" };

type Adopsi = {
  id: number;
  idpohon: string;
  nama: string;
  nama_sertifikat: string | null;
  email: string | null;
  price: number;
  desa: string;
  certnum: string | null;
  proses: number;
  localname: string | null;
};
type Ringkasan = {
  invoice: string;
  confirmation: Record<string, unknown>;
  mitra_id: number | null;
  mitra_nama: string | null;
  adopsi: Adopsi[];
  jumlah_pohon: number;
  total: number;
  penghalang: string[];
};
type Riwayat = {
  id: number;
  alasan: string;
  diajukan_oleh: number;
  diajukan_nama: string | null;
  status: string;
  diputus_nama: string | null;
  diputus_at: string | null;
  catatan_putusan: string | null;
  created_at: string;
};

export default async function AdminInvoiceDetailPage(props: PageProps<"/admin/invoice/[invoice]">) {
  const session = await requireAdminLevel();
  const { invoice } = await props.params;
  const kode = decodeURIComponent(invoice).replace(/^#/, "");
  const sp = await props.searchParams;

  let data: Ringkasan | null = null;
  let riwayat: Riwayat[] = [];
  try {
    const res = await apiGet<{ value?: string; data?: Ringkasan | null; riwayat?: Riwayat[] }>(
      `admininvoicedetail?invoice=${encodeURIComponent(kode)}`,
      { "X-Admin-Key": process.env.ADMIN_API_KEY ?? "" },
    );
    data = res.data ?? null;
    riwayat = Array.isArray(res.riwayat) ? res.riwayat : [];
  } catch {
    // notFound di bawah
  }
  if (!data && riwayat.length === 0) notFound();

  const menunggu = riwayat.find((r) => r.status === "menunggu");
  const conf = data?.confirmation ?? {};
  const statusConf = String(conf.confirmation ?? "");
  const kembaliKe = `/admin/invoice/${encodeURIComponent(kode)}`;

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
      <Link href="/admin/invoice" className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 hover:text-emerald-800 dark:text-emerald-300">
        <ArrowLeft className="h-4 w-4" /> Kembali ke Daftar Invoice
      </Link>

      {sp?.diajukan && (
        <SuccessPopup paramKey="diajukan" title="Pengajuan terkirim">
          Pengajuan penghapusan tercatat dan menunggu persetujuan <strong>admin lain</strong>. Invoice belum dihapus sampai disetujui.
        </SuccessPopup>
      )}
      {sp?.dibatalkan && <SuccessPopup paramKey="dibatalkan" title="Dibatalkan">Pengajuan penghapusan dibatalkan.</SuccessPopup>}
      {sp?.error && (
        <SuccessPopup paramKey="error" tone="err" title="Gagal" buttonLabel="Tutup">
          {String(sp.error)}
        </SuccessPopup>
      )}

      <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
        <h1 className="text-2xl font-bold pa-hgrad">Invoice #{kode}</h1>
        {data && statusConf !== "cancel" && <InvoicePdfButton invoice={kode} lunas={statusConf === "yes"} besar />}
      </div>

      {!data ? (
        <p className="mt-4 rounded-xl border border-dashed border-zinc-300 px-4 py-6 text-sm text-zinc-500 dark:border-night-700">
          Invoice ini sudah tidak ada (telah dihapus). Riwayat pengajuannya tetap tersimpan di bawah.
        </p>
      ) : (
        <>
          <div className="mt-4 grid gap-3 rounded-2xl border border-emerald-100 pa-card p-5 shadow-sm sm:grid-cols-2 lg:grid-cols-4 dark:border-night-700">
            <div>
              <p className="text-xs text-zinc-500">Pemesan</p>
              <p className="font-semibold text-zinc-800 dark:text-zinc-100">{data.mitra_nama ?? String(conf.name ?? "-")}</p>
              <p className="text-xs text-zinc-500">{String(conf.email ?? "")}</p>
            </div>
            <div>
              <p className="text-xs text-zinc-500">Tanggal</p>
              <p className="font-semibold">{waktuAudit(String(conf.created_at ?? conf.tanggal ?? ""))}</p>
              <p className="text-xs text-zinc-500">Metode {String(conf.methode ?? "-")}</p>
            </div>
            <div>
              <p className="text-xs text-zinc-500">Status pembayaran</p>
              <p className="font-semibold">{statusConf === "yes" ? "Lunas" : statusConf === "cancel" ? "Batal" : "Menunggu"}</p>
            </div>
            <div>
              <p className="text-xs text-zinc-500">Total</p>
              <p className="text-xl font-bold text-emerald-700">{rupiah(data.total)}</p>
              <p className="text-xs text-zinc-500">{data.jumlah_pohon} pohon</p>
            </div>
          </div>

          <div className="mt-5 overflow-x-auto rounded-2xl border border-emerald-100 pa-card shadow-sm dark:border-night-700">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="pa-thead border-b border-emerald-100 text-xs uppercase tracking-wide dark:border-night-700">
                <tr>
                  <th className="px-4 py-3">Kode Pohon</th>
                  <th className="px-4 py-3">Pengadopsi</th>
                  <th className="px-4 py-3">Lokasi</th>
                  <th className="px-4 py-3">Sertifikat</th>
                  <th className="px-4 py-3 text-right">Harga</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-emerald-50 dark:divide-night-800">
                {data.adopsi.map((a) => (
                  <tr key={a.id}>
                    <td className="px-4 py-3">
                      <span className="font-mono text-xs font-semibold">{a.idpohon}</span>
                      {a.localname && <span className="block text-xs text-zinc-500">{a.localname}</span>}
                    </td>
                    <td className="px-4 py-3">
                      {(a.nama_sertifikat || a.nama || "—").trim()}
                      {a.email && <span className="block text-xs text-zinc-500">{a.email}</span>}
                    </td>
                    <td className="px-4 py-3">{namaDesa(a.desa) || "-"}</td>
                    <td className="px-4 py-3 font-mono text-xs">{a.certnum || "—"}</td>
                    <td className="px-4 py-3 text-right">{rupiah(Number(a.price) || 0)}</td>
                  </tr>
                ))}
                {data.adopsi.length === 0 && (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-zinc-500">Tidak ada baris adopsi pada invoice ini.</td></tr>
                )}
              </tbody>
            </table>
          </div>

          <section className="mt-6 rounded-2xl border border-red-100 bg-red-50/40 p-5 dark:border-red-900/50 dark:bg-red-950/20">
            <h2 className="flex items-center gap-2 font-bold text-red-800 dark:text-red-300">
              <Trash2 className="h-5 w-5" aria-hidden /> Penghapusan invoice
            </h2>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">
              Penghapusan perlu disetujui <strong>admin lain</strong> — pengaju tidak dapat menyetujui pengajuannya sendiri.
              Setelah disetujui: semua baris adopsi & sertifikatnya dihapus, pohon dikembalikan menjadi tersedia,
              reservasi & pesanan mitra terkait ditutup, dan data pembayaran invoice dihapus. Semua tercatat di Audit Log
              beserta salinan data sebelum dihapus.
            </p>

            {data.penghalang.length > 0 ? (
              <div className="mt-3 flex gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                <div>
                  <p className="font-semibold">Invoice ini tidak bisa dihapus lewat menu ini:</p>
                  <ul className="mt-1 list-disc pl-5">
                    {data.penghalang.map((p) => <li key={p}>{p}</li>)}
                  </ul>
                </div>
              </div>
            ) : menunggu ? (
              <div className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                <p>
                  Sudah diajukan oleh <strong>{menunggu.diajukan_nama}</strong> pada {waktuAudit(menunggu.created_at)} — menunggu persetujuan admin lain.
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Link href="/admin/persetujuan-hapus" className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700">
                    <ClipboardCheck className="h-3.5 w-3.5" aria-hidden /> Buka Persetujuan Hapus
                  </Link>
                  {menunggu.diajukan_oleh === session.userId && (
                    <form action={batalkanPengajuanHapus}>
                      <input type="hidden" name="id" value={menunggu.id} />
                      <input type="hidden" name="invoice" value={kode} />
                      <input type="hidden" name="kembali" value={kembaliKe} />
                      <ConfirmSubmit message="Batalkan pengajuan penghapusan invoice ini?" confirmLabel="Ya, Batalkan" className="rounded-lg border border-amber-300 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100">
                        Batalkan pengajuan
                      </ConfirmSubmit>
                    </form>
                  )}
                </div>
              </div>
            ) : (
              <form action={ajukanHapusInvoice} className="mt-3 space-y-2">
                <input type="hidden" name="invoice" value={kode} />
                <label htmlFor="alasan" className="block text-sm font-semibold text-zinc-700 dark:text-zinc-200">Alasan penghapusan</label>
                <textarea
                  id="alasan"
                  name="alasan"
                  required
                  minLength={10}
                  maxLength={2000}
                  rows={3}
                  placeholder="Contoh: salah pilih pohon kelas 200 rb, seharusnya 100 rb sesuai anggaran program. Kelebihan bayar dikembalikan."
                  className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm outline-none focus:border-red-400 dark:border-night-700 dark:bg-night-950 dark:text-zinc-100"
                />
                <ConfirmSubmit
                  message={`Ajukan penghapusan invoice #${kode} (${data.jumlah_pohon} pohon, ${rupiah(data.total)})? Penghapusan baru dijalankan setelah disetujui admin lain.`}
                  confirmLabel="Ya, Ajukan"
                  className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
                >
                  <Trash2 className="h-4 w-4" aria-hidden /> Ajukan Penghapusan
                </ConfirmSubmit>
              </form>
            )}
          </section>
        </>
      )}

      {riwayat.length > 0 && (
        <section className="mt-6">
          <h2 className="font-bold text-zinc-800 dark:text-zinc-100">Riwayat pengajuan penghapusan</h2>
          <ul className="mt-2 space-y-2">
            {riwayat.map((r) => {
              const st = STATUS_PENGAJUAN[r.status] ?? { label: r.status, cls: "bg-zinc-100 text-zinc-600" };
              return (
                <li key={r.id} className="rounded-xl border border-zinc-200 p-3 text-sm dark:border-night-700">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${st.cls}`}>{st.label}</span>
                    <span className="text-xs text-zinc-500">#{r.id} · diajukan {r.diajukan_nama} · {waktuAudit(r.created_at)}</span>
                  </div>
                  <p className="mt-1 text-zinc-700 dark:text-zinc-200">Alasan: {r.alasan}</p>
                  {r.diputus_nama && (
                    <p className="mt-1 text-xs text-zinc-500">
                      Diputuskan oleh {r.diputus_nama} · {waktuAudit(r.diputus_at)}
                      {r.catatan_putusan ? ` — ${r.catatan_putusan}` : ""}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </main>
  );
}
