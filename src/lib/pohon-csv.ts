import { apiGet, type ApiTree } from "@/lib/api";
import { namaDesa, tampilanStatusTree } from "@/lib/format";

// Pembentuk CSV data pohon — dipakai ekspor Kelola Pohon & Status Pohon.

const csvCell = (v: string | number | null | undefined) => {
  const s = v === null || v === undefined ? "" : String(v);
  return /["',\n\r;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export async function namaMitraMap(): Promise<Map<number, string>> {
  try {
    const mrows = await apiGet<Record<string, unknown>[]>("mitralist");
    return new Map(mrows.map((m) => [Number(m.id), String(m.nama ?? "")]));
  } catch {
    return new Map();
  }
}

export function buatCsvPohon(
  trees: (ApiTree & { lokasi?: string; provinsi?: string; pengasuh?: string; tglAdopsi?: string | null; tglPesan?: string | null })[],
  mitraNama: Map<number, string>,
  ekstra = false,
): string {
  const header = [
    "No",
    "ID Pohon",
    "Nama Lokal",
    "Spesies",
    "Famili",
    "Lokasi",
    ...(ekstra ? ["Provinsi"] : []),
    "Diameter (cm)",
    "Keliling (cm)",
    "Tinggi (m)",
    "Status",
    ...(ekstra ? ["Pengasuh", "Tgl Adopsi", "Tgl Pesan"] : []),
    "Unggulan",
    "Harga",
    "Jumlah Adopsi",
    "Dipesan Atas Nama",
    "Mitra",
    "Alasan Beku",
    "Beku Sampai",
    "Tgl Exp",
    "Latitude",
    "Longitude",
  ];
  const lines = trees.map((t, i) =>
    [
      i + 1,
      t.code,
      t.localName,
      t.species,
      t.family,
      t.lokasi ?? namaDesa(t.desa),
      ...(ekstra ? [t.provinsi ?? ""] : []),
      t.diameterCm,
      t.kelilingCm,
      t.heightM,
      tampilanStatusTree(t).label,
      ...(ekstra ? [t.pengasuh && t.pengasuh !== "-" ? t.pengasuh : "", t.tglAdopsi ?? "", t.tglPesan ?? ""] : []),
      t.highlight === 1 ? "Ya" : "Tidak",
      t.priceIdr,
      t.adoptionCount,
      t.reservedName,
      t.mitraId ? (mitraNama.get(t.mitraId) ?? `#${t.mitraId}`) : "",
      t.frozen ? t.frozenReason : "",
      t.frozen ? t.frozenUntil : "",
      t.tglExp,
      t.lat,
      t.lng,
    ]
      .map(csvCell)
      .join(","),
  );
  // BOM agar Excel membaca UTF-8 dengan benar.
  return "\uFEFF" + [header.join(","), ...lines].join("\r\n");
}

export function tanggalFile(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date()).replace(/-/g, "");
}

export const bagianNamaFile = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
