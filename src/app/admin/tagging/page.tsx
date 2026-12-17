import Image from "next/image";
import LokasiPohonButton from "@/components/admin/lokasi-pohon-button";
import Link from "next/link";
import { CheckCircle2, Printer, X } from "lucide-react";
import { requireAdmin } from "@/lib/guard";
import { apiAssetUrl, apiPost, mapOrderRows, type ApiOrderRow } from "@/lib/api";
import { rupiah } from "@/lib/format";
import TaggingForm from "@/components/admin/tagging-form";
import CancelOrderButton from "@/components/admin/cancel-order-button";
import CancelProsesButton from "@/components/admin/cancel-proses-button";
import PapanCheck from "@/components/admin/papan-check";
import PapanCheckAll from "@/components/admin/papan-check-all";
import PapanBatchBar from "@/components/admin/papan-batch-bar";
import { desainPapanOrders } from "@/lib/desain-papan";
import DesaFilter from "@/components/admin/desa-filter";
import { updateOrderNote, accTagging, hapusFotoTagging } from "@/lib/actions/tagging";
import ConfirmSubmit from "@/components/admin/confirm-submit";
import SuccessPopup from "@/components/admin/success-popup";

export const metadata = { title: "Order Tagging" };

const TABS = [
  { value: "1", label: "Baru" },
  { value: "2", label: "Diproses" },
  { value: "3", label: "Selesai" },
];

const PROSES_BADGE: Record<number, { label: string; className: string }> = {
  1: { label: "Baru", className: "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300" },
  2: { label: "Diproses", className: "bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300" },
  3: { label: "Selesai", className: "bg-emerald-50 text-emerald-700 dark:bg-night-800 dark:text-emerald-300" },
};

export default async function TaggingPage({
  searchParams,
}: PageProps<"/admin/tagging">) {
  const session = await requireAdmin();
  const sp = await searchParams;
  const prosesFilter = ["1", "2", "3"].includes(String(sp.proses)) ? String(sp.proses) : "1";
  const desaFilter = String((Array.isArray(sp?.desa) ? sp.desa[0] : sp?.desa) ?? "").trim();
  // Admin program (level 1) melihat order tagging dari SEMUA desa (param
  // `semua` di endpoint) + filter desa; petugas tetap hanya desa tugasnya.
  const isAdmin = (session.level ?? 1) === 1;

  let orders: ApiOrderRow[] = [];
  let fetchError = false;
  try {
    orders = mapOrderRows(
      await apiPost<Record<string, unknown>[]>("ordercustomerbypengurus", {
        iduser: session.userId,
        ...(isAdmin ? { semua: 1 } : {}),
      }),
    ).sort((a, b) => b.id - a.id);
  } catch {
    fetchError = true;
  }
  // Hanya order terverifikasi yang siap ditandai (paritas mobile).
  const taggable = orders.filter((o) => o.confirmation === "yes");
  const desaOptions = isAdmin
    ? [...new Set(taggable.map((o) => o.desa).filter(Boolean))].sort()
    : [];
  const dalamDesa =
    isAdmin && desaFilter ? taggable.filter((o) => o.desa === desaFilter) : taggable;
  const filtered = prosesFilter ? dalamDesa.filter((o) => String(o.proses) === prosesFilter) : dalamDesa;

  // Foto tagging per order, di-scope per idadopsi (siklus order ini) lewat
  // fototagingorder per invoice — riwayat foto siklus adopsi LAMA tidak ikut,
  // sehingga pohon yang pernah ditandai di adopsi sebelumnya tetap dianggap
  // belum ditagging untuk order berjalan.
  const fotosByOrder: Record<number, { id: number; url: string }[]> = {};
  await Promise.all(
    [...new Set(filtered.map((o) => o.invoice))].map(async (inv) => {
      try {
        const rows = await apiPost<
          { idadopsi?: number | string; foto?: { id?: number | string; url?: string }[] }[]
        >("fototagingorder", { invoice: inv });
        for (const r of rows) {
          fotosByOrder[Number(r.idadopsi)] = (r.foto ?? []).flatMap((f) => {
            const url = apiAssetUrl(f.url);
            const id = Number(f.id);
            return url && id > 0 ? [{ id, url }] : [];
          });
        }
      } catch {
        // kartu tetap dirender tanpa foto
      }
    }),
  );

  // Catatan internal per order (getnoted; '-' berarti belum ada).
  const notes: Record<number, string> = {};
  await Promise.all(
    filtered.map(async (o) => {
      try {
        const res = await apiPost<{ message?: string }>("getnoted", { idorder: o.id });
        const n = String(res.message ?? "").trim();
        notes[o.id] = n && n !== "-" ? n : "";
      } catch {
        notes[o.id] = "";
      }
    }),
  );

  // Latar papan per order (desain custom mitra/program) untuk unduh massal.
  const desainPapan = await desainPapanOrders(taggable).catch(() => ({}) as Record<number, string | null>);

  const countFor = (v: string) => dalamDesa.filter((o) => String(o.proses) === v).length;

  const tabHref = (v: string) => {
    const p = new URLSearchParams();
    p.set("proses", v);
    if (isAdmin && desaFilter) p.set("desa", desaFilter);
    return `/admin/tagging?${p.toString()}`;
  };

  // Pohon "sudah ditagging" = punya foto tagging ATAU proses selesai —
  // papan taging-nya tak perlu dicetak lagi (dikeluarkan dari seleksi massal).
  const taggedIds = filtered
    .filter((o) => (fotosByOrder[o.id]?.length ?? 0) > 0 || o.proses === 3)
    .map((o) => o.id);
  // Papan yang bisa diconteng (belum ditagging) pada tampilan aktif —
  // dipakai tombol "Conteng Semua" petugas.
  const checkable = filtered.filter(
    (o) => (fotosByOrder[o.id]?.length ?? 0) === 0 && o.proses !== 3,
  );

  return (
    <main className="w-full px-6 py-8 lg:px-10">
      <h1 className="text-xl font-bold pa-hgrad">Order Tagging</h1>
      <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
        Pohon terverifikasi yang menunggu ditandai di lapangan. Petugas klik <span className="font-semibold text-emerald-700 dark:text-emerald-300">Mulai
        Proses</span>, tunggu acc admin, lalu unggah foto tagging dan tandai selesai — sertifikat
        pengadopsi terbit otomatis setelah selesai (paritas aplikasi mobile).
        Conteng kartu <span className="font-semibold text-emerald-700 dark:text-emerald-300">Papan</span> untuk
        mengunduh beberapa papan taging sekaligus dalam satu file ZIP — pohon yang sudah memiliki
        foto tagging otomatis dikeluarkan dari unduhan massal.
      </p>
      {isAdmin && (
        <p className="mt-1 text-xs text-zinc-400 dark:text-zinc-500">
          Sebagai admin, daftar ini mencakup order dari semua desa — gunakan filter desa untuk mempersempit.
        </p>
      )}

      {sp?.mulai && (
        <SuccessPopup paramKey="mulai" title="Permintaan Dikirim">
          Permintaan proses dikirim — menunggu persetujuan admin.
        </SuccessPopup>
      )}
      {sp?.acc && (
        <SuccessPopup paramKey="acc" title="Disetujui">
          Permintaan disetujui — petugas dapat mengunggah foto dan catatan.
        </SuccessPopup>
      )}
      {sp?.tolak && (
        <SuccessPopup paramKey="tolak" tone="warn" title="Ditolak">
          Permintaan ditolak — order kembali ke daftar Baru.
        </SuccessPopup>
      )}
      {sp?.selesai && (
        <SuccessPopup paramKey="selesai" title="Selesai">
          Order selesai — pohon kini berstatus teradopsi.
        </SuccessPopup>
      )}
      {sp?.catatan && (
        <SuccessPopup paramKey="catatan" title="Tersimpan">
          Catatan order tersimpan.
        </SuccessPopup>
      )}
      {sp?.fotodihapus && (
        <SuccessPopup paramKey="fotodihapus" title="Foto Dihapus">
          Foto tagging dihapus.
        </SuccessPopup>
      )}
      {sp?.batal && (
        <SuccessPopup paramKey="batal" title="Order Dibatalkan">
          Order dibatalkan — pohon pada invoice dikembalikan ke tersedia dan pengadopsi dinotifikasi.
        </SuccessPopup>
      )}
      {sp?.batalproses && (
        <SuccessPopup paramKey="batalproses" title="Proses Dibatalkan">
          Proses tagging dibatalkan — order kembali ke daftar Baru.
        </SuccessPopup>
      )}
      {sp?.error && (
        <SuccessPopup paramKey="error" tone="err" title="Gagal" buttonLabel="Tutup">
          {String(sp.error)}
        </SuccessPopup>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-2">
        {TABS.map((tab) => (
          <Link
            key={tab.value}
            href={tabHref(tab.value)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
              prosesFilter === tab.value
                ? "pa-btn-primary text-white shadow-sm"
                : "border border-emerald-200 dark:border-night-700 pa-card text-emerald-800 hover:bg-emerald-50 dark:hover:bg-night-800"
            }`}
          >
            {tab.label} ({countFor(tab.value)})
          </Link>
        ))}
        {isAdmin && desaOptions.length > 0 && (
          <span className="ml-auto">
            <DesaFilter options={desaOptions} value={desaFilter} proses={prosesFilter} />
          </span>
        )}
        {/* Petugas: conteng sekaligus semua pohon yang akan diproses. */}
        {!isAdmin && (
          <span className="ml-auto">
            <PapanCheckAll orders={checkable} />
          </span>
        )}
      </div>

      {fetchError && (
        <p className="mt-8 rounded-xl bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-600 dark:text-red-400">
          Gagal memuat order. Muat ulang halaman untuk mencoba lagi.
        </p>
      )}

      <div className="mt-6 space-y-4">
        {filtered.map((order) => {
          const badge = PROSES_BADGE[order.proses] ?? {
            label: `Proses ${order.proses}`,
            className: "bg-zinc-100 text-zinc-600 dark:text-zinc-300",
          };
          const jmlFoto = fotosByOrder[order.id]?.length ?? 0;
          const tagged = jmlFoto > 0 || order.proses === 3;
          return (
            <div
              key={order.id}
              className="rounded-2xl border border-emerald-100 dark:border-night-700 pa-card p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  {order.photoUrl && (
                    <Image
                      src={order.photoUrl}
                      alt={order.localName}
                      width={56}
                      height={56}
                      className="h-14 w-14 rounded-xl object-cover"
                    />
                  )}
                  <div>
                    <p className="font-semibold text-emerald-950 dark:text-emerald-50">
                      {order.localName}{" "}
                      <span className="font-mono text-xs font-semibold text-emerald-700">
                        {order.idpohon}
                      </span>
                    </p>
                    <p className="text-sm text-zinc-500 dark:text-zinc-400">
                      {order.nama} · {order.invoice} · <span className="capitalize">{order.desa}</span>
                    </p>
                  </div>
                </div>
                <span className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${badge.className}`}
                  >
                    {badge.label}
                  </span>
                  {order.proses === 2 && !order.acc && (
                    <span
                      data-testid="chip-menunggu-acc"
                      className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
                    >
                      Menunggu Acc Admin
                    </span>
                  )}
                </span>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-zinc-600 dark:text-zinc-300">
                <span className="font-semibold text-emerald-800">{rupiah(order.price)}</span>
                {order.tglAdopt && <span>Adopsi: {order.tglAdopt}</span>}
                {order.lat && order.lng ? (
                  <LokasiPohonButton
                    lat={order.lat}
                    lng={order.lng}
                    kode={order.idpohon}
                    nama={order.localName}
                  />
                ) : null}
                {tagged ? (
                  <span
                    data-testid="chip-sudah-tagging"
                    title="Pohon ini sudah memiliki catatan tagging — papan otomatis dikeluarkan dari unduhan massal"
                    className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Sudah ditagging{jmlFoto > 0 ? ` (${jmlFoto} foto)` : ""}
                  </span>
                ) : (
                  <PapanCheck order={order} />
                )}
                <Link
                  href={`/admin/tagging/${order.id}/papan`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 px-3 py-1 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-50 dark:border-night-700 dark:text-emerald-300 dark:hover:bg-night-800"
                >
                  <Printer className="h-3.5 w-3.5" /> Papan Taging
                </Link>
                {order.proses !== 3 && isAdmin && (
                  <CancelOrderButton
                    confirmasiId={order.confirmasiId}
                    invoice={order.invoice}
                    idpohon={order.idpohon}
                    localName={order.localName}
                    nama={order.nama}
                  />
                )}
                {order.proses !== 3 && isAdmin && (
                  /* Fitur admin: hapus invoice (batal order per-invoice) —
                     alur backend sama dengan "Batalkan Order". */
                  <CancelOrderButton
                    confirmasiId={order.confirmasiId}
                    invoice={order.invoice}
                    idpohon={order.idpohon}
                    localName={order.localName}
                    nama={order.nama}
                    label="Hapus Invoice"
                    konfirmasi="Ya, Hapus Invoice"
                    judul="Hapus invoice ini?"
                  />
                )}
                {/* Petugas TIDAK boleh membatalkan order — hanya membatalkan
                    proses (kembalikan ke Baru), khusus order yang sedang
                    diproses (kebalikan "Mulai Proses"). */}
                {!isAdmin && order.proses === 2 && (
                  <CancelProsesButton id={order.id} idpohon={order.idpohon} localName={order.localName} />
                )}
              </div>

              {fotosByOrder[order.id]?.length > 0 && (
                <div className="mt-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-zinc-400 dark:text-zinc-500">
                    Foto tagging ({fotosByOrder[order.id].length})
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {fotosByOrder[order.id].map((f, i) => (
                      <div key={f.id} className="relative">
                        <Image
                          src={f.url}
                          alt={`Foto tagging ${i + 1}`}
                          width={64}
                          height={64}
                          className="h-16 w-16 rounded-lg border border-emerald-100 dark:border-night-700 object-cover"
                        />
                        {order.proses === 2 && order.acc && (
                          <form action={hapusFotoTagging} className="absolute -right-1.5 -top-1.5">
                            <input type="hidden" name="id" value={f.id} />
                            <ConfirmSubmit
                              testId="hapus-foto-tagging"
                              title="Hapus foto ini"
                              message="Hapus foto tagging ini? Foto dihapus permanen dari server."
                              confirmLabel="Ya, Hapus"
                              className="flex h-6 w-6 items-center justify-center rounded-full bg-red-600 text-white shadow-sm transition-colors hover:bg-red-700"
                            >
                              <X className="h-3.5 w-3.5" />
                            </ConfirmSubmit>
                          </form>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {order.proses === 2 && order.acc ? (
                <form
                  action={updateOrderNote}
                  className="mt-3 flex flex-wrap items-end gap-2 rounded-xl bg-emerald-50/60 px-3 py-2.5 dark:bg-night-800/50"
                >
                  <input type="hidden" name="id" value={order.id} />
                  <label className="min-w-0 flex-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                    Catatan order
                    <input
                      name="note"
                      defaultValue={notes[order.id] ?? ""}
                      maxLength={200}
                      placeholder="Catatan internal untuk order ini (mis. kondisi pohon, jadwal kunjungan)…"
                      className="mt-1 w-full rounded-lg border border-emerald-200 bg-white px-3 py-1.5 text-sm font-normal text-zinc-800 outline-none focus:border-emerald-500 dark:border-night-700 dark:bg-night-950 dark:text-zinc-100"
                    />
                  </label>
                  <button
                    type="submit"
                    className="rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-100 dark:border-night-700 dark:bg-night-900 dark:text-emerald-300 dark:hover:bg-night-800"
                  >
                    Simpan Catatan
                  </button>
                </form>
              ) : (
                notes[order.id] && (
                  <p className="mt-3 rounded-xl bg-emerald-50/60 px-3 py-2.5 text-sm text-zinc-600 dark:bg-night-800/50 dark:text-zinc-300">
                    <span className="text-xs font-semibold uppercase tracking-wide text-zinc-400 dark:text-zinc-500">
                      Catatan order:{" "}
                    </span>
                    {notes[order.id]}
                  </p>
                )
              )}

              {order.proses === 2 && !order.acc && (
                <div className="mt-4 border-t border-emerald-50 pt-4 dark:border-night-800">
                  {isAdmin ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="mr-auto text-sm text-zinc-600 dark:text-zinc-300">
                        Petugas meminta izin memproses tagging — acc untuk membuka form foto &amp;
                        catatan.
                      </p>
                      <form action={accTagging}>
                        <input type="hidden" name="id" value={order.id} />
                        <input type="hidden" name="aksi" value="acc" />
                        <button
                          type="submit"
                          data-testid="btn-acc-tagging"
                          className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
                        >
                          Acc
                        </button>
                      </form>
                      <form action={accTagging}>
                        <input type="hidden" name="id" value={order.id} />
                        <input type="hidden" name="aksi" value="tolak" />
                        <ConfirmSubmit
                          className="rounded-xl border border-red-300 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-100 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300 dark:hover:bg-red-950/60"
                          message={`Tolak permintaan tagging pohon ${order.idpohon}? Order kembali ke daftar Baru dan petugas bisa mengajukan ulang.`}
                          confirmLabel="Ya, Tolak"
                          testId="btn-tolak-tagging"
                        >
                          Tolak
                        </ConfirmSubmit>
                      </form>
                    </div>
                  ) : (
                    <p className="text-sm text-zinc-500 dark:text-zinc-400">
                      Menunggu persetujuan admin — form foto &amp; catatan terbuka setelah
                      disetujui.
                    </p>
                  )}
                </div>
              )}

              {order.proses === 1 && isAdmin && (
                <p className="mt-4 border-t border-emerald-50 pt-4 text-sm text-zinc-500 dark:border-night-800 dark:text-zinc-400">
                  Menunggu petugas memulai proses.
                </p>
              )}

              {(order.proses === 2 && order.acc) || (order.proses === 1 && !isAdmin) ? (
                <div className="mt-4 border-t border-emerald-50 pt-4 dark:border-night-800">
                  <TaggingForm
                    id={order.id}
                    idpohon={order.idpohon}
                    proses={order.proses}
                    acc={order.acc}
                    isAdmin={isAdmin}
                  />
                </div>
              ) : null}
            </div>
          );
        })}
        {filtered.length === 0 && !fetchError && (
          <p className="rounded-2xl border border-dashed border-emerald-200 dark:border-night-700 bg-emerald-50 dark:bg-night-800/40 px-4 py-10 text-center text-sm text-zinc-500 dark:text-zinc-400">
            Tidak ada order pada filter ini.
          </p>
        )}
      </div>

      {filtered.length > 0 && <PapanBatchBar taggedIds={taggedIds} desain={desainPapan} />}
    </main>
  );
}
