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
  /** Tahun acuan filter: tahun adopsi (diadopsi) / tahun pesan (dipesan). */
  tahun: string | null;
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

let cache: { at: number; rows: Record<string, unknown>[] } | null = null;
let sedangAmbil: Promise<Record<string, unknown>[]> | null = null;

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

async function semuaMentah(): Promise<Record<string, unknown>[]> {
  const umur = cache ? Date.now() - cache.at : Infinity;
  if (cache && umur < TTL_MS) return cache.rows;
  if (!sedangAmbil) {
    sedangAmbil = ambilSemuaMentah()
      .then((rows) => {
        cache = { at: Date.now(), rows };
        return rows;
      })
      .finally(() => {
        sedangAmbil = null;
      });
  }
  // Data lama masih ada → tampilkan dulu, segarkan di belakang.
  if (cache) {
    sedangAmbil.catch(() => {});
    return cache.rows;
  }
  return sedangAmbil;
}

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
  const [mentah, desaList] = await Promise.all([
    semuaMentah(),
    apiGet<Record<string, unknown>[]>("getdesa")
      .then((r) => r.map(mapDesa))
      .catch(() => [] as ApiDesa[]),
  ]);
  const peta = petaLokasi(desaList);
  const trees = mapTrees(mentah);
  const pohon = trees.map((t, i) => {
    const r = mentah[i];
    const statusKey = statusEfektif(r);
    const tglPesan = tanggalValid(r.tgl_pesan);
    const tglAdopsi = tanggalValid(r.tgl_adopt);
    const d = peta.get(kunciDesa(t.desa));
    return {
      ...t,
      pengasuh: String(r.pengasuh ?? "").trim(),
      tglPesan,
      tglAdopsi,
      statusKey,
      tahun:
        statusKey === "ADOPTED"
          ? (tglAdopsi?.slice(0, 4) ?? null)
          : statusKey === "RESERVED"
            ? (tglPesan?.slice(0, 4) ?? null)
            : null,
      lokasi: d ? labelLokasi(d) : t.desa,
      lokasiNama: d?.name ?? t.desa,
      provinsi: d?.provinsi?.trim() || "Lainnya",
    };
  });
  return { pohon, desaList };
}

export type FilterStatusPohon = {
  provinsi?: string;
  desa?: string; // nama desa
  tahun?: string;
  q?: string;
};

// Filter selain status (status dipakai terpisah untuk kartu jumlah).
export function saringPohon(pohon: PohonStatus[], f: FilterStatusPohon): PohonStatus[] {
  const needle = (f.q ?? "").trim().toLowerCase();
  return pohon.filter(
    (t) =>
      (!f.provinsi || t.provinsi === f.provinsi) &&
      (!f.desa || t.lokasiNama === f.desa) &&
      (!f.tahun || t.tahun === f.tahun) &&
      (!needle ||
        t.code.toLowerCase().includes(needle) ||
        t.localName.toLowerCase().includes(needle) ||
        (t.species ?? "").toLowerCase().includes(needle)),
  );
}
