import { requireAdminLevel } from "@/lib/guard";
import { apiGet, mapDesa, mapTrees, type ApiDesa } from "@/lib/api";
import { namaDesa } from "@/lib/format";
import StatusPohonTable, { type BarisStatusPohon } from "@/components/admin/status-pohon-table";
import StatusPohonChart from "@/components/admin/status-pohon-chart";

export const metadata = { title: "Admin — Status Pohon" };

// Tab status → nilai filter `status` API pohonmapall (status efektif sama
// dengan Kelola Pohon: pohon beku / dipesan admin tidak ikut tiga tab ini).
const STATUS_API: Record<string, string> = {
  diadopsi: "ADOPTED",
  tersedia: "AVAILABLE",
  dipesan: "RESERVED",
};

const totalDari = (r: PromiseSettledResult<{ total?: number }>) =>
  r.status === "fulfilled" ? Number(r.value.total) || 0 : null;

export default async function StatusPohonPage(props: PageProps<"/admin/status-pohon">) {
  await requireAdminLevel();
  const sp = await props.searchParams;
  const ambil = (k: string) => {
    const v = sp[k];
    return String((Array.isArray(v) ? v[0] : v) ?? "").trim();
  };

  const status = STATUS_API[ambil("status")] ? ambil("status") : "";
  const desa = ambil("desa");
  const q = ambil("q");
  const page = Math.max(1, Number(ambil("page")) || 1);
  const perPage = Math.min(200, Math.max(5, Number(ambil("per")) || 50));

  let desaList: ApiDesa[] = [];
  try {
    desaList = (await apiGet<Record<string, unknown>[]>("getdesa")).map(mapDesa);
  } catch {
    // grafik & dropdown lokasi kosong
  }

  // Filter dasar (lokasi + pencarian) dipakai tabel & hitungan tiap tab.
  const desaApi = desa ? await nilaiDesaApi(desa, desaList) : "";
  const dasar = new URLSearchParams();
  if (desaApi) dasar.set("desa", desaApi);
  if (q) dasar.set("q", q);
  const hitung = (s?: string) => {
    const p = new URLSearchParams(dasar);
    p.set("page", "1");
    p.set("per_page", "1");
    if (s) p.set("status", s);
    return apiGet<{ total?: number }>(`pohonmapall?${p.toString()}`);
  };

  const tabel = new URLSearchParams(dasar);
  tabel.set("page", String(page));
  tabel.set("per_page", String(perPage));
  if (status) tabel.set("status", STATUS_API[status]);

  const [resTabel, ...resHitung] = await Promise.allSettled([
    apiGet<{ data?: Record<string, unknown>[]; total?: number }>(`pohonmapall?${tabel.toString()}`),
    hitung(),
    hitung("ADOPTED"),
    hitung("AVAILABLE"),
    hitung("RESERVED"),
  ]);

  let rows: BarisStatusPohon[] = [];
  let total = 0;
  const fetchError = resTabel.status === "rejected";
  if (resTabel.status === "fulfilled") {
    const mentah = resTabel.value.data ?? [];
    rows = mapTrees(mentah).map((t, i) => ({
      ...t,
      pengasuh: String(mentah[i].pengasuh ?? "").trim(),
      tglPesan: tanggalValid(mentah[i].tgl_pesan),
      tglAdopsi: tanggalValid(mentah[i].tgl_adopt),
    }));
    total = Number(resTabel.value.total) || 0;
  }
  const [semua, diadopsi, tersedia, dipesan] = resHitung.map(totalDari);

  const lokasiOpsi = desaList
    .map((d) => ({ value: d.name, label: tampilLokasi(d), provinsi: d.provinsi?.trim() || "Lainnya" }))
    .sort((a, b) => a.provinsi.localeCompare(b.provinsi) || a.label.localeCompare(b.label));
  const lokasiAktif = lokasiOpsi.find((l) => l.value === desa)?.label ?? "";

  return (
    <main className="w-full px-6 py-8 lg:px-10">
      <h1 className="text-xl font-bold pa-hgrad">Status Pohon</h1>
      <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
        Pantau seluruh pohon berdasarkan status: diadopsi, tersedia, dan dipesan. Filter per
        lokasi, cari, lalu ekspor ke CSV.
      </p>

      <StatusPohonChart
        data={desaList.map((d) => ({
          lokasi: tampilLokasi(d),
          provinsi: d.provinsi?.trim() || "Lainnya",
          diadopsi: d.adopted,
          tersedia: d.available,
          lainnya: Math.max(0, d.total - d.adopted - d.available),
        }))}
      />

      {fetchError ? (
        <p className="mt-8 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600 dark:bg-red-950/40 dark:text-red-400">
          Gagal memuat data pohon. Muat ulang halaman untuk mencoba lagi.
        </p>
      ) : (
        <StatusPohonTable
          rows={rows}
          total={total}
          page={page}
          perPage={perPage}
          status={status}
          desa={desa}
          desaApi={desaApi}
          q={q}
          lokasiOpsi={lokasiOpsi}
          lokasiAktif={lokasiAktif}
          jumlah={{ semua, diadopsi, tersedia, dipesan }}
          statusApi={status ? STATUS_API[status] : ""}
        />
      )}
    </main>
  );
}

// "0000-00-00" / kosong → null.
function tanggalValid(v: unknown): string | null {
  const s = String(v ?? "").trim();
  return /^\d{4}-\d{2}-\d{2}/.test(s) && !s.startsWith("0000") ? s.slice(0, 10) : null;
}

// Nama tampilan lokasi. Kolom `label` tabel desa kadang berisi slug
// ("longlake") dan kadang nama tampilan ("Long Nyau") — pilih yang terbaca.
function tampilLokasi(d: ApiDesa): string {
  const label = (d.label ?? "").trim();
  if (label && (label.includes(" ") || label !== label.toLowerCase())) return label;
  return namaDesa(d.name) || label;
}

// API mencocokkan kolom data_pohon.desa persis, padahal sebagian lokasi
// menyimpan pohonnya dengan nama ("Long Pada") dan sebagian dengan label
// slug ("longlake"). Pakai nama; bila kosong, coba label.
async function nilaiDesaApi(desa: string, desaList: ApiDesa[]): Promise<string> {
  const label = desaList.find((d) => d.name === desa)?.label?.trim();
  if (!label || label.toLowerCase() === desa.toLowerCase()) return desa;
  try {
    const res = await apiGet<{ total?: number }>(
      `pohonmapall?page=1&per_page=1&desa=${encodeURIComponent(desa)}`,
    );
    return Number(res.total) > 0 ? desa : label;
  } catch {
    return desa;
  }
}
