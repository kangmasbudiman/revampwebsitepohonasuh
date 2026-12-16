import type { ApiAdopsiTerKini } from "@/lib/api";
import { kunciDesa } from "@/lib/format";
import { semuaRiwayat } from "@/lib/status-pohon";

// adopsiterkini tidak membawa info hadiah. Nama penerima ada di riwayat
// adopsi (data_adopsi.nama = nama di sertifikat), jadi dicocokkan di sini
// lewat kode + lokasi + tanggal adopsi.

const norm = (v: string) => v.toLowerCase().replace(/[^a-z0-9]/g, "");

/** Nama di sertifikat kadang berisi jabatan ("Nama: CEO …") atau karakter rusak di depan. */
function bersihkanNama(v: string): string {
  return v
    .replace(/^[^\p{L}\p{N}]+/u, "")
    .split(":")[0]
    .trim();
}

/** Sama orang bila namanya sama, atau satu adalah awal yang lain ("Rezha" vs "Rezha Bayu …"). */
function orangSama(a: string, b: string): boolean {
  const x = norm(a);
  const y = norm(b);
  return x === y || x.startsWith(y) || y.startsWith(x);
}

export async function tandaiHadiah(items: ApiAdopsiTerKini[]): Promise<ApiAdopsiTerKini[]> {
  if (items.length === 0) return items;
  let riwayat: Record<string, unknown>[] = [];
  try {
    riwayat = await semuaRiwayat();
  } catch {
    return items;
  }
  const butuh = new Set(items.map((it) => it.code.trim().toUpperCase()));
  const peta = new Map<string, string>();
  for (const r of riwayat) {
    const kode = String(r.idpohon ?? "").trim().toUpperCase();
    if (!butuh.has(kode)) continue;
    const k = `${kode}|${kunciDesa(String(r.desa ?? ""))}|${String(r.tgl_adopt ?? "").slice(0, 10)}`;
    if (!peta.has(k)) peta.set(k, String(r.nama ?? ""));
  }
  return items.map((it) => {
    const nama = bersihkanNama(
      peta.get(`${it.code.trim().toUpperCase()}|${kunciDesa(it.desa)}|${(it.tanggal ?? "").slice(0, 10)}`) ?? "",
    );
    const hadiah = nama !== "" && it.adopter.trim() !== "" && !orangSama(nama, it.adopter);
    return { ...it, penerima: hadiah ? nama : null };
  });
}
