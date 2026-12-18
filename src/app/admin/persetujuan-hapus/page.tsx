import Link from "next/link";
import { CheckCircle2, ClipboardCheck, Hourglass, Inbox, XCircle } from "lucide-react";
import { apiGet } from "@/lib/api";
import { requireAdminLevel } from "@/lib/guard";
import { rupiah, waktuAudit } from "@/lib/format";
import { batalkanPengajuanHapus, putuskanHapusInvoice } from "@/lib/actions/hapus-invoice";
import { STATUS_PENGAJUAN } from "@/lib/status-pengajuan";
import SuccessPopup from "@/components/admin/success-popup";
import ConfirmSubmit from "@/components/admin/confirm-submit";

export const metadata = { title: "Admin — Persetujuan Hapus Invoice" };

type Pengajuan = {
  id: number;
  invoice: string;
  alasan: string;
  diajukan_oleh: number;
  diajukan_nama: string | null;
  status: string;
  diputus_oleh: number | null;
  diputus_nama: string | null;
  diputus_at: string | null;
  catatan_putusan: string | null;
  created_at: string;
  ringkasan: {
    mitra_nama: string | null;
    pemesan: string | null;
    jumlah_pohon: number;
    total: number;
    adopsi: { idpohon: string; nama: string; certnum: string | null; price: number; localname: string | null }[];
  };
  hasil: {
    pohon_dikembalikan: string[];
    pohon_tidak_dikembalikan: string[];
    pesanan_dihapus: number[];
    adopsi_dihapus: number;
  } | null;
};

const PER = 20;

export default async function PersetujuanHapusPage(props: PageProps<"/admin/persetujuan-hapus">) {
  const session = await requireAdminLevel();
  const sp = await props.searchParams;
  const tab = sp?.tab === "riwayat" ? "riwayat" : "menunggu";
  const page = Math.max(1, Number(sp?.page ?? 1) || 1);

  let rows: Pengajuan[] = [];
  let total = 0;
  let jmlMenunggu = 0;
  let gagal = false;
  try {
    const p = new URLSearchParams({ status: tab, page: String(page), per_page: String(PER) });
    const res = await apiGet<{ data?: Pengajuan[]; total?: number; menunggu?: number }>(
      `pengajuanhapuslist?${p.toString()}`,
      { "X-Admin-Key": process.env.ADMIN_API_KEY ?? "" },
    );
    rows = Array.isArray(res.data) ? res.data : [];
    total = Number(res.total ?? 0);
    jmlMenunggu = Number(res.menunggu ?? 0);
  } catch {
    gagal = true;
  }
  const pages = Math.max(1, Math.ceil(total / PER));
  const link = (t: string, n = 1) => `/admin/persetujuan-hapus?tab=${t}${n > 1 ? `&page=${n}` : ""}`;
  const kodeOf = (inv: string) => inv.replace(/^#/, "");

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
      <h1 className="flex items-center gap-2 text-2xl font-bold pa-hgrad">
        <ClipboardCheck className="h-7 w-7 text-emerald-600" aria-hidden /> Persetujuan Hapus Invoice
      </h1>
      <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
        Penghapusan invoice diajukan dari <Link href="/admin/invoice" className="font-semibold text-emerald-700 underline dark:text-emerald-300">Daftar Invoice</Link> dan
        harus disetujui admin lain. Pengaju tidak dapat menyetujui pengajuannya sendiri.
      </p>

      {sp?.disetujui && <SuccessPopup paramKey="disetujui" title="Disetujui">Invoice telah dihapus dan tercatat di Audit Log.</SuccessPopup>}
      {sp?.ditolak && <SuccessPopup paramKey="ditolak" title="Ditolak">Pengajuan ditolak. Invoice tidak diubah.</SuccessPopup>}
      {sp?.dibatalkan && <SuccessPopup paramKey="dibatalkan" title="Dibatalkan">Pengajuan dibatalkan.</SuccessPopup>}
      {sp?.error && (
        <SuccessPopup paramKey="error" tone="err" title="Gagal" buttonLabel="Tutup">
          {String(sp.error)}
        </SuccessPopup>
      )}

      <div className="mt-5 flex gap-2 border-b border-emerald-100 dark:border-night-700">
        <Link href={link("menunggu")} className={`-mb-px inline-flex items-center gap-1.5 border-b-2 px-3 py-2 text-sm font-semibold ${tab === "menunggu" ? "border-emerald-600 text-emerald-700 dark:text-emerald-300" : "border-transparent text-zinc-500"}`}>
          <Hourglass className="h-4 w-4" aria-hidden /> Menunggu
          {jmlMenunggu > 0 && <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-bold text-white">{jmlMenunggu}</span>}
        </Link>
        <Link href={link("riwayat")} className={`-mb-px inline-flex items-center gap-1.5 border-b-2 px-3 py-2 text-sm font-semibold ${tab === "riwayat" ? "border-emerald-600 text-emerald-700 dark:text-emerald-300" : "border-transparent text-zinc-500"}`}>
          Riwayat Persetujuan
        </Link>
      </div>

      {gagal ? (
        <p className="mt-6 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">Gagal memuat data pengajuan.</p>
      ) : rows.length === 0 ? (
        <div className="mt-8 flex flex-col items-center gap-2 rounded-2xl border border-dashed border-emerald-200 px-6 py-14 text-center dark:border-night-700">
          <Inbox className="h-10 w-10 text-emerald-300" aria-hidden />
          <p className="text-sm text-zinc-500">{tab === "menunggu" ? "Tidak ada pengajuan yang menunggu persetujuan." : "Belum ada riwayat persetujuan."}</p>
        </div>
      ) : (
        <ul className="mt-5 space-y-4">
          {rows.map((r) => {
            const st = STATUS_PENGAJUAN[r.status] ?? { label: r.status, cls: "bg-zinc-100 text-zinc-600" };
            const milikSendiri = r.diajukan_oleh === session.userId;
            const pemilik = r.ringkasan.mitra_nama ?? r.ringkasan.pemesan ?? "-";
            return (
              <li key={r.id} className="rounded-2xl border border-emerald-100 pa-card p-5 shadow-sm dark:border-night-700">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <Link href={`/admin/invoice/${encodeURIComponent(kodeOf(r.invoice))}`} className="font-mono text-sm font-bold text-emerald-800 hover:underline dark:text-emerald-300">
                      {r.invoice}
                    </Link>
                    <span className="ml-2 font-semibold text-zinc-800 dark:text-zinc-100">{pemilik}</span>
                    <p className="text-xs text-zinc-500">
                      Pengajuan #{r.id} · {r.ringkasan.jumlah_pohon} pohon · {rupiah(r.ringkasan.total)}
                    </p>
                  </div>
                  <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${st.cls}`}>{st.label}</span>
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {r.ringkasan.adopsi.map((a) => (
                    <span key={`${a.idpohon}-${a.certnum}`} className="rounded-lg bg-zinc-50 px-2 py-1 text-xs text-zinc-700 dark:bg-night-900 dark:text-zinc-300">
                      <span className="font-mono font-semibold">{a.idpohon}</span> · {a.nama || "—"} · {rupiah(a.price)}
                    </span>
                  ))}
                </div>

                <dl className="mt-3 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-[auto_1fr]">
                  <dt className="text-zinc-500">Diajukan</dt>
                  <dd>{r.diajukan_nama ?? "-"} · {waktuAudit(r.created_at)}{milikSendiri && <span className="ml-1 text-xs text-zinc-500">(Anda)</span>}</dd>
                  <dt className="text-zinc-500">Alasan</dt>
                  <dd className="whitespace-pre-line">{r.alasan}</dd>
                  {r.diputus_nama && (
                    <>
                      <dt className="text-zinc-500">{r.status === "dibatalkan" ? "Dibatalkan" : "Diputuskan"}</dt>
                      <dd>{r.diputus_nama} · {waktuAudit(r.diputus_at)}</dd>
                    </>
                  )}
                  {r.catatan_putusan && (
                    <>
                      <dt className="text-zinc-500">Catatan</dt>
                      <dd className="whitespace-pre-line">{r.catatan_putusan}</dd>
                    </>
                  )}
                  {r.hasil && (
                    <>
                      <dt className="text-zinc-500">Hasil</dt>
                      <dd className="text-xs leading-relaxed">
                        {r.hasil.adopsi_dihapus} adopsi dihapus. Pohon kembali tersedia: {r.hasil.pohon_dikembalikan.join(", ") || "-"}.
                        {r.hasil.pohon_tidak_dikembalikan.length > 0 && ` Tidak dikembalikan: ${r.hasil.pohon_tidak_dikembalikan.join(", ")}.`}
                        {r.hasil.pesanan_dihapus.length > 0 && ` Pesanan mitra ditutup: #${r.hasil.pesanan_dihapus.join(", #")}.`}
                      </dd>
                    </>
                  )}
                </dl>

                {r.status === "menunggu" && (
                  milikSendiri ? (
                    <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                      <span>Ini pengajuan Anda — menunggu persetujuan admin lain.</span>
                      <form action={batalkanPengajuanHapus}>
                        <input type="hidden" name="id" value={r.id} />
                        <input type="hidden" name="invoice" value={kodeOf(r.invoice)} />
                        <input type="hidden" name="kembali" value="/admin/persetujuan-hapus" />
                        <ConfirmSubmit message="Batalkan pengajuan penghapusan ini?" confirmLabel="Ya, Batalkan" className="rounded-lg border border-amber-300 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100">
                          Batalkan pengajuan
                        </ConfirmSubmit>
                      </form>
                    </div>
                  ) : (
                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      <form action={putuskanHapusInvoice} className="space-y-2 rounded-xl border border-red-100 p-3 dark:border-red-900/50">
                        <input type="hidden" name="id" value={r.id} />
                        <input type="hidden" name="invoice" value={kodeOf(r.invoice)} />
                        <input type="hidden" name="keputusan" value="setuju" />
                        <textarea name="catatan" rows={2} maxLength={2000} placeholder="Catatan persetujuan (opsional)" className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm dark:border-night-700 dark:bg-night-950" />
                        <ConfirmSubmit
                          message={`Setujui dan HAPUS invoice ${r.invoice} (${pemilik}, ${r.ringkasan.jumlah_pohon} pohon, ${rupiah(r.ringkasan.total)})? Adopsi, sertifikat, dan data pembayarannya dihapus; pohon kembali tersedia.`}
                          confirmLabel="Ya, Setujui & Hapus"
                          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-red-600 px-3 py-2 text-sm font-semibold text-white hover:bg-red-700"
                        >
                          <CheckCircle2 className="h-4 w-4" aria-hidden /> Setujui & Hapus
                        </ConfirmSubmit>
                      </form>
                      <form action={putuskanHapusInvoice} className="space-y-2 rounded-xl border border-zinc-200 p-3 dark:border-night-700">
                        <input type="hidden" name="id" value={r.id} />
                        <input type="hidden" name="invoice" value={kodeOf(r.invoice)} />
                        <input type="hidden" name="keputusan" value="tolak" />
                        <textarea name="catatan" rows={2} required minLength={5} maxLength={2000} placeholder="Alasan penolakan (wajib)" className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm dark:border-night-700 dark:bg-night-950" />
                        <ConfirmSubmit message={`Tolak pengajuan penghapusan invoice ${r.invoice}?`} confirmLabel="Ya, Tolak" className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-zinc-300 px-3 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-night-700 dark:text-zinc-200">
                          <XCircle className="h-4 w-4" aria-hidden /> Tolak
                        </ConfirmSubmit>
                      </form>
                    </div>
                  )
                )}
              </li>
            );
          })}
        </ul>
      )}

      {pages > 1 && (
        <nav className="mt-4 flex items-center justify-end gap-2 text-xs">
          {page > 1 && <Link href={link(tab, page - 1)} className="rounded-xl border border-emerald-200 px-3 py-2 font-semibold text-emerald-700">Sebelumnya</Link>}
          <span className="rounded-xl bg-emerald-50 px-3 py-2 font-semibold text-emerald-800">{page} / {pages}</span>
          {page < pages && <Link href={link(tab, page + 1)} className="rounded-xl border border-emerald-200 px-3 py-2 font-semibold text-emerald-700">Berikutnya</Link>}
        </nav>
      )}
    </main>
  );
}
