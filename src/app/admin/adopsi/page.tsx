import { requireAdminLevel } from "@/lib/guard";
import SuccessPopup from "@/components/admin/success-popup";
import { apiGet, mapAdopsis, mapDesa, mapMitra, type ApiAdopsi } from "@/lib/api";
import { kunciDesa, namaDesa } from "@/lib/format";
import AdopsiTable from "@/components/admin/adopsi-table";

export const metadata = { title: "Data Adopsi" };

export default async function DataAdopsiPage({
  searchParams,
}: PageProps<"/admin/adopsi">) {
  await requireAdminLevel();
  const sp = await searchParams;

  let rows: ApiAdopsi[] = [];
  const provinsiByDesa: Record<string, string | null> = {};
  const namaByDesa: Record<string, string> = {};
  let mitraList: { id: number; nama: string }[] = [];
  let fetchError = false;
  try {
    rows = mapAdopsis(await apiGet<Record<string, unknown>[]>("adopsilist"));
    const desaRows = await apiGet<Record<string, unknown>[]>("getdesa");
    // data_adopsi menyimpan nama desa dalam beberapa bentuk (nama lengkap,
    // label tanpa spasi, huruf kecil). Kunci keduanya — juga versi ternormalisasi —
    // supaya provinsi & nama tampilan tetap cocok untuk semua baris.
    for (const d of desaRows.map(mapDesa)) {
      const prov = d.provinsi?.trim() || null;
      const tampil = d.label?.trim() || namaDesa(d.name);
      for (const k of [d.name, d.label, kunciDesa(d.name), kunciDesa(d.label)]) {
        if (!k) continue;
        provinsiByDesa[k] = prov;
        namaByDesa[k] = tampil;
      }
    }
    const mrows = await apiGet<Record<string, unknown>[]>("mitralist");
    mitraList = mrows.map(mapMitra).map((m) => ({ id: m.id, nama: m.nama }));
  } catch {
    fetchError = true;
  }

  return (
    <main className="w-full px-6 py-8 lg:px-10">
      <h1 className="text-xl font-bold pa-hgrad">Data Adopsi</h1>
      <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
        Seluruh catatan adopsi pohon beserta grafik dana dan total donasi. Filter per provinsi
        dan lokasi, cari, sunting, hapus, cetak QR label pohon, atau ekspor ke CSV.
      </p>

      {sp?.saved && (
        <SuccessPopup paramKey="saved" title="Tersimpan">
          Perubahan data adopsi tersimpan.
        </SuccessPopup>
      )}
      {sp?.deleted && (
        <SuccessPopup paramKey="deleted" title="Terhapus">
          Data adopsi dihapus. Pohon tanpa adopsi tersisa otomatis dikembalikan ke tersedia.
        </SuccessPopup>
      )}
      {sp?.error && (
        <SuccessPopup paramKey="error" tone="err" title="Gagal" buttonLabel="Tutup">
          {String(sp.error)}
        </SuccessPopup>
      )}

      {fetchError ? (
        <p className="mt-8 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600 dark:bg-red-950/40 dark:text-red-400">
          Gagal memuat data adopsi. Muat ulang halaman untuk mencoba lagi.
        </p>
      ) : (
        <AdopsiTable
          rows={rows}
          provinsiByDesa={provinsiByDesa}
          namaByDesa={namaByDesa}
          initialQuery={(Array.isArray(sp?.q) ? sp.q[0] : sp.q) ?? ""}
          mitras={mitraList}
        />
      )}
    </main>
  );
}
