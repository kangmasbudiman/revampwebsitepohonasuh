import { apiGet, mapDesa, mapTrees, type ApiDesa, type ApiTree } from "@/lib/api";
import { kunciDesa, labelLokasi, petaLokasi } from "@/lib/format";

// Data halaman admin Status Pohon. API pohonmapall hanya bisa memfilter
// desa/status/pencarian, padahal halaman ini butuh filter provinsi & tahun
// adopsi/pesan — jadi seluruh pohon diambil (paralel per halaman 200 baris),
// disimpan di memori server beberapa menit, lalu disaring di sini.

export type StatusKey = "ADOPTED" | "AVAILABLE" | "RESERVED" | "RESERVED_ADMIN" | "FROZEN" | "MITRA";

export type PohonStatus = ApiTree & {
  pengasuh: string;
  tglPesan: string | null;
  tglAdopsi: string | null;
  statusKey: StatusKey;
  /** Riwayat adopsi per tahun (data_adopsi) — adopsi terakhir di tahun itu. */
  riwayat: Record<string, { tgl: string; pengasuh: string }>;
  /** Diisi saat filter tahun: baris ini = adopsi di tahun itu; nilainya status pohon saat ini. */
  statusSekarang?: ApiTree["status"];
  /** Tahun pesan bila sedang dipesan. */
  tahunPesan: string | null;
  lokasi: string; // nama tampilan lokasi
  lokasiNama: string; // nama desa (nilai dropdown lokasi)
  provinsi: string;
};

export const TAB_STATUS: Record<string, StatusKey> = {
  diadopsi: "ADOPTED",
  tersedia: "AVAILABLE",
  dipesan: "RESERVED",
};

const PER_PAGE = 200;
const TTL_MS = 5 * 60 * 1000;

type Mentah = Record<string, unknown>[];

// Cache memori dengan TTL; data lama tetap disajikan sambil disegarkan.
function buatCache(ambil: () => Promise<Mentah>): () => Promise<Mentah> {
  let cache: { at: number; rows: Mentah } | null = null;
  let sedangAmbil: Promise<Mentah> | null = null;
  return async () => {
    const umur = cache ? Date.now() - cache.at : Infinity;
    if (cache && umur < TTL_MS) return cache.rows;
    if (!sedangAmbil) {
      sedangAmbil = ambil()
        .then((rows) => {
          cache = { at: Date.now(), rows };
          return rows;
        })
        .finally(() => {
          sedangAmbil = null;
        });
    }
    if (cache) {
      sedangAmbil.catch(() => {});
      return cache.rows;
    }
    return sedangAmbil;
  };
}

async function ambilSemuaMentah(): Promise<Record<string, unknown>[]> {
  const halaman = (p: number) =>
    apiGet<{ data?: Record<string, unknown>[]; total?: number }>(
      `pohonmapall?page=${p}&per_page=${PER_PAGE}`,
    );
  const pertama = await halaman(1);
  const total = Number(pertama.total) || 0;
  const jumlahHal = Math.min(500, Math.ceil(total / PER_PAGE));
  const sisa = Array.from({ length: Math.max(0, jumlahHal - 1) }, (_, i) => i + 2);
  const hasil: Record<string, unknown>[][] = [pertama.data ?? []];
  // 8 permintaan bersamaan agar API tidak dibanjiri.
  let i = 0;
  await Promise.all(
    Array.from({ length: 8 }, async () => {
      while (i < sisa.length) {
        const p = sisa[i++];
        hasil[p - 1] = (await halaman(p)).data ?? [];
      }
    }),
  );
  return hasil.flat();
}

const semuaMentah = buatCache(ambilSemuaMentah);
// Riwayat adopsi lengkap (data_adopsi, ±11 rb baris) — data_pohon.tgl_adopt
// hanya menyimpan adopsi terakhir, jadi filter tahun memakai riwayat ini.
export const semuaRiwayat = buatCache(async () => {
  const r = await apiGet<Mentah>("adopsilist");
  return Array.isArray(r) ? r : [];
});

function tanggalValid(v: unknown): string | null {
  const s = String(v ?? "").trim();
  return /^\d{4}-\d{2}-\d{2}/.test(s) && !s.startsWith("0000") ? s.slice(0, 10) : null;
}

// Status efektif — sama dengan urutan backend (Kelola Pohon): dipesan admin
// menang atas beku, beku menang atas adopsi.
function statusEfektif(r: Record<string, unknown>): StatusKey {
  if (Number(r.reserved_admin) === 1) return "RESERVED_ADMIN";
  if (String(r.beku ?? "").toLowerCase() === "yes") return "FROZEN";
  const a = String(r.adopted ?? "").toLowerCase();
  if (a === "adopted") return "ADOPTED";
  if (r.mitra_id !== null && r.mitra_id !== undefined && r.mitra_id !== "") return "MITRA";
  return a === "reserved" ? "RESERVED" : "AVAILABLE";
}

export async function ambilStatusPohon(): Promise<{ pohon: PohonStatus[]; desaList: ApiDesa[] }> {
  const [mentah, riwayatMentah, desaList] = await Promise.all([
    semuaMentah(),
    semuaRiwayat().catch(() => [] as Mentah),
    apiGet<Record<string, unknown>[]>("getdesa")
      .then((r) => r.map(mapDesa))
      .catch(() => [] as ApiDesa[]),
  ]);
  const peta = petaLokasi(desaList);
  const namaDesa = (v: string) => peta.get(kunciDesa(v))?.name ?? v;
  const kunci = (desa: string, kode: string) => `${kunciDesa(namaDesa(desa))}|${kode.trim().toUpperCase()}`;

  // Riwayat per pohon, dicocokkan lewat lokasi + kode. Kode saja tidak cukup:
  // kode yang sama dipakai di beberapa desa (mis. A001 di Rantau Kermas & Simanau).
  type Riwayat = PohonStatus["riwayat"];
  const perKunci = new Map<string, Riwayat>();
  for (const r of riwayatMentah) {
    const tgl = tanggalValid(r.tgl_adopt);
    const kode = String(r.idpohon ?? "").trim().toUpperCase();
    if (!tgl || !kode) continue;
    const k = kunci(String(r.desa ?? ""), kode);
    const rw = perKunci.get(k) ?? {};
    const y = tgl.slice(0, 4);
    if (!rw[y] || rw[y].tgl < tgl) rw[y] = { tgl, pengasuh: String(r.donatur ?? r.nama ?? "").trim() };
    perKunci.set(k, rw);
  }

  const trees = mapTrees(mentah);
  const pohon = trees.map((t, i) => {
    const r = mentah[i];
    const statusKey = statusEfektif(r);
    const tglPesan = tanggalValid(r.tgl_pesan);
    const tglAdopsi = tanggalValid(r.tgl_adopt);
    const pengasuh = String(r.pengasuh ?? "").trim();
    const d = peta.get(kunciDesa(t.desa));
    const riwayat: Riwayat = { ...(perKunci.get(kunci(t.desa, t.code)) ?? {}) };
    // Adopsi aktif yang belum tercatat di riwayat tetap dihitung.
    if (statusKey === "ADOPTED" && tglAdopsi && !riwayat[tglAdopsi.slice(0, 4)]) {
      riwayat[tglAdopsi.slice(0, 4)] = { tgl: tglAdopsi, pengasuh };
    }
    return {
      ...t,
      pengasuh,
      tglPesan,
      tglAdopsi,
      statusKey,
      riwayat,
      tahunPesan: statusKey === "RESERVED" ? (tglPesan?.slice(0, 4) ?? null) : null,
      lokasi: d ? labelLokasi(d) : t.desa,
      lokasiNama: d?.name ?? t.desa,
      provinsi: d?.provinsi?.trim() || "Lainnya",
    };
  });
  return { pohon, desaList };
}

/** Semua tahun yang punya adopsi (riwayat) atau pesanan aktif — terbaru dulu. */
export function daftarTahun(pohon: PohonStatus[]): string[] {
  const s = new Set<string>();
  for (const t of pohon) {
    for (const y of Object.keys(t.riwayat)) s.add(y);
    if (t.tahunPesan) s.add(t.tahunPesan);
  }
  return [...s].sort().reverse();
}

export type FilterStatusPohon = {
  provinsi?: string;
  desa?: string; // nama desa
  tahun?: string;
  q?: string;
  bulan?: string; // "01".."12" — bulan tanggal adopsi/pesan (dipakai bersama tahun)
  pemilik?: string; // "mitra" | "individu"
  harga?: string; // harga persis (rupiah)
};

export const URUT_STATUS_POHON: Record<string, string> = {
  terbaru: "Terbaru diadopsi/dipesan",
  terlama: "Terlama diadopsi/dipesan",
  kode: "Kode pohon (A–Z)",
  "harga-tinggi": "Harga tertinggi",
  "harga-rendah": "Harga terendah",
};

export const NAMA_BULAN = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

/** Tanggal yang ditampilkan di kolom Tanggal: adopsi (diadopsi) atau pesan (dipesan). */
export function tanggalAktivitas(t: PohonStatus): string | null {
  if (t.statusKey === "AVAILABLE") return null;
  if (t.status === "ADOPTED" && t.tglAdopsi) return t.tglAdopsi;
  // Dipesan / dipesan mitra / dipesan admin: tanggal pesan.
  return t.tglPesan ?? t.tglAdopsi;
}

// Default: terbaru diadopsi/dipesan di atas; pohon tanpa tanggal (tersedia)
// selalu di bawah, diurutkan per kode.
export function urutkanPohon(rows: PohonStatus[], urut: string): PohonStatus[] {
  const kode = (a: PohonStatus, b: PohonStatus) => a.code.localeCompare(b.code, "id", { numeric: true });
  const salinan = [...rows];
  if (urut === "kode") return salinan.sort(kode);
  if (urut === "harga-tinggi") return salinan.sort((a, b) => b.priceIdr - a.priceIdr || kode(a, b));
  if (urut === "harga-rendah") return salinan.sort((a, b) => a.priceIdr - b.priceIdr || kode(a, b));
  const arah = urut === "terlama" ? 1 : -1;
  return salinan.sort((a, b) => {
    const ta = tanggalAktivitas(a);
    const tb = tanggalAktivitas(b);
    if (ta && tb && ta !== tb) return ta < tb ? -arah : arah;
    if (ta && !tb) return -1;
    if (!ta && tb) return 1;
    return kode(a, b);
  });
}

// Filter selain status (status dipakai terpisah untuk kartu jumlah).
// Dengan filter tahun: pohon yang pernah diadopsi pada tahun itu dihitung
// "Diadopsi" (tanggal & pengasuh dari adopsi tahun itu, walau kini sudah
// tersedia lagi), ditambah pohon yang sedang dipesan sejak tahun itu.
export function saringPohon(pohon: PohonStatus[], f: FilterStatusPohon): PohonStatus[] {
  const dasar = saringDasar(pohon, f);
  const harga = Number(f.harga) || 0;
  const bulan = f.tahun && /^(0[1-9]|1[0-2])$/.test(f.bulan ?? "") ? `${f.tahun}-${f.bulan}` : "";
  if (!harga && !bulan && !f.pemilik) return dasar;
  return dasar.filter((t) => {
    if (harga && t.priceIdr !== harga) return false;
    if (f.pemilik === "mitra" && t.mitraId == null) return false;
    if (f.pemilik === "individu" && t.mitraId != null) return false;
    if (bulan && !(tanggalAktivitas(t) ?? "").startsWith(bulan)) return false;
    return true;
  });
}

function saringDasar(pohon: PohonStatus[], f: FilterStatusPohon): PohonStatus[] {
  const needle = (f.q ?? "").trim().toLowerCase();
  const hasil: PohonStatus[] = [];
  for (const t of pohon) {
    if (f.provinsi && t.provinsi !== f.provinsi) continue;
    if (f.desa && t.lokasiNama !== f.desa) continue;
    if (
      needle &&
      !t.code.toLowerCase().includes(needle) &&
      !t.localName.toLowerCase().includes(needle) &&
      !(t.species ?? "").toLowerCase().includes(needle) &&
      !t.pengasuh.toLowerCase().includes(needle) &&
      !(t.reservedName ?? "").toLowerCase().includes(needle) &&
      !Object.values(t.riwayat).some((r) => r.pengasuh.toLowerCase().includes(needle))
    ) {
      continue;
    }
    if (!f.tahun) {
      hasil.push(t);
      continue;
    }
    const adopsi = t.riwayat[f.tahun];
    if (adopsi) {
      hasil.push({
        ...t,
        status: "ADOPTED",
        statusKey: "ADOPTED",
        statusSekarang: t.status,
        tglAdopsi: adopsi.tgl,
        pengasuh: adopsi.pengasuh || t.pengasuh,
      });
    } else if (t.tahunPesan === f.tahun) {
      hasil.push(t);
    }
  }
  return hasil;
}
