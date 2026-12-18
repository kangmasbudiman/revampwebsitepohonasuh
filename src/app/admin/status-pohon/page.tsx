import { requireAdminLevel } from "@/lib/guard";
import { labelLokasi } from "@/lib/format";
import {
  NAMA_BULAN,
  TAB_STATUS,
  URUT_STATUS_POHON,
  ambilStatusPohon,
  daftarTahun,
  saringPohon,
  urutkanPohon,
} from "@/lib/status-pohon";
import StatusPohonTable from "@/components/admin/status-pohon-table";
import StatusPohonChart, { type TitikStatusLokasi } from "@/components/admin/status-pohon-chart";

export const metadata = { title: "Admin — Status Pohon" };

export default async function StatusPohonPage(props: PageProps<"/admin/status-pohon">) {
  await requireAdminLevel();
  const sp = await props.searchParams;
  const ambil = (k: string) => {
    const v = sp[k];
    return String((Array.isArray(v) ? v[0] : v) ?? "").trim();
  };

  const status = TAB_STATUS[ambil("status")] ? ambil("status") : "";
  const provinsi = ambil("provinsi");
  const desa = ambil("desa");
  const tahunParam = /^\d{4}$/.test(ambil("tahun")) ? ambil("tahun") : "";
  const q = ambil("q");
  const urut = URUT_STATUS_POHON[ambil("urut")] ? ambil("urut") : "terbaru";
  const pemilik = ["mitra", "individu"].includes(ambil("pemilik")) ? ambil("pemilik") : "";
  const hargaParam = /^\d+$/.test(ambil("harga")) ? ambil("harga") : "";
  const page = Math.max(1, Number(ambil("page")) || 1);
  const perPage = Math.min(200, Math.max(5, Number(ambil("per")) || 50));

  let data: Awaited<ReturnType<typeof ambilStatusPohon>> | null = null;
  try {
    data = await ambilStatusPohon();
  } catch {
    data = null;
  }

  if (!data) {
    return (
      <main className="w-full px-6 py-8 lg:px-10">
        <h1 className="text-xl font-bold pa-hgrad">Status Pohon</h1>
        <p className="mt-8 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600 dark:bg-red-950/40 dark:text-red-400">
          Gagal memuat data pohon. Muat ulang halaman untuk mencoba lagi.
        </p>
      </main>
    );
  }

  const { pohon, desaList } = data;
  // Lokasi harus berada di provinsi terpilih; bila tidak, abaikan lokasi.
  const desaValid =
    desa && (!provinsi || desaList.some((d) => d.name === desa && (d.provinsi?.trim() || "Lainnya") === provinsi))
      ? desa
      : "";

  // Pilihan tahun mengikuti provinsi & lokasi terpilih (tiap lokasi mulai
  // diadopsi di tahun berbeda); tahun di luar pilihan itu diabaikan.
  const tahunOpsi = daftarTahun(saringPohon(pohon, { provinsi, desa: desaValid }));
  const tahun = tahunOpsi.includes(tahunParam) ? tahunParam : "";

  // Bulan hanya berlaku bila tahun dipilih.
  const bulan = tahun && /^(0[1-9]|1[0-2])$/.test(ambil("bulan")) ? ambil("bulan") : "";
  const hargaOpsi = [
    ...new Set(saringPohon(pohon, { provinsi, desa: desaValid }).map((t) => t.priceIdr).filter((h) => h > 0)),
  ].sort((a, b) => a - b);
  const harga = hargaOpsi.includes(Number(hargaParam)) ? hargaParam : "";

  const tersaring = saringPohon(pohon, { provinsi, desa: desaValid, tahun, q, bulan, pemilik, harga });
  const hitung = (k?: string) => (k ? tersaring.filter((t) => t.statusKey === k).length : tersaring.length);
  const jumlah = {
    semua: hitung(),
    diadopsi: hitung("ADOPTED"),
    tersedia: hitung("AVAILABLE"),
    dipesan: hitung("RESERVED"),
  };

  const barisStatus = status ? tersaring.filter((t) => t.statusKey === TAB_STATUS[status]) : tersaring;
  const terurut = urutkanPohon(barisStatus, urut);
  const total = terurut.length;
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const hal = Math.min(page, totalPages);
  const rows = terurut.slice((hal - 1) * perPage, hal * perPage);

  // Grafik mengikuti filter provinsi, lokasi, tahun & pencarian.
  const perLokasi = new Map<string, TitikStatusLokasi>();
  for (const t of tersaring) {
    const titik = perLokasi.get(t.lokasi) ?? { lokasi: t.lokasi, diadopsi: 0, tersedia: 0, dipesan: 0, lainnya: 0 };
    if (t.statusKey === "ADOPTED") titik.diadopsi++;
    else if (t.statusKey === "AVAILABLE") titik.tersedia++;
    else if (t.statusKey === "RESERVED") titik.dipesan++;
    else titik.lainnya++;
    perLokasi.set(t.lokasi, titik);
  }

  const provinsiOpsi = [...new Set(desaList.map((d) => d.provinsi?.trim() || "Lainnya"))].sort();
  const lokasiOpsi = desaList
    .map((d) => ({ value: d.name, label: labelLokasi(d), provinsi: d.provinsi?.trim() || "Lainnya" }))
    .filter((l) => !provinsi || l.provinsi === provinsi)
    .sort((a, b) => a.provinsi.localeCompare(b.provinsi) || a.label.localeCompare(b.label));

  const keterangan = [
    provinsi,
    lokasiOpsi.find((l) => l.value === desaValid)?.label,
    tahun && (bulan ? `${NAMA_BULAN[Number(bulan) - 1]} ${tahun}` : `Tahun ${tahun}`),
    pemilik === "mitra" ? "Mitra" : pemilik === "individu" ? "Individu" : "",
    harga && `Rp ${Number(harga).toLocaleString("id-ID")}`,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <main className="w-full px-6 py-8 lg:px-10">
      <h1 className="text-xl font-bold pa-hgrad">Status Pohon</h1>
      <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
        Pantau seluruh pohon berdasarkan status: diadopsi, tersedia, dan dipesan. Filter per
        provinsi, lokasi, tahun/bulan, pemilik, dan harga, urutkan (default: terbaru diadopsi), cari, lalu ekspor ke CSV.
      </p>

      <StatusPohonChart data={[...perLokasi.values()]} keterangan={keterangan || "Semua data"} />

      <StatusPohonTable
        rows={rows}
        total={total}
        page={hal}
        perPage={perPage}
        status={status}
        provinsi={provinsi}
        desa={desaValid}
        tahun={tahun}
        q={q}
        urut={urut}
        bulan={bulan}
        pemilik={pemilik}
        harga={harga}
        hargaOpsi={hargaOpsi}
        provinsiOpsi={provinsiOpsi}
        lokasiOpsi={lokasiOpsi}
        tahunOpsi={tahunOpsi}
        keterangan={keterangan}
        jumlah={jumlah}
      />
    </main>
  );
}
