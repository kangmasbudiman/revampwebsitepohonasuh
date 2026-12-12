// Perhitungan jarak & arah antar dua koordinat (tanpa library) — dipakai
// peta "Lokasi Pohon" Order Tagging untuk menuntun petugas ke pohon.

export type Titik = { lat: number; lng: number };

const R_BUMI = 6371008.8; // meter (radius rata-rata)
const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;

/** Jarak garis lurus (haversine) dalam meter. */
export function jarakMeter(a: Titik, b: Titik): number {
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R_BUMI * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Arah awal dari a ke b dalam derajat (0 = Utara, searah jarum jam). */
export function arahDerajat(a: Titik, b: Titik): number {
  const y = Math.sin(rad(b.lng - a.lng)) * Math.cos(rad(b.lat));
  const x =
    Math.cos(rad(a.lat)) * Math.sin(rad(b.lat)) -
    Math.sin(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.cos(rad(b.lng - a.lng));
  return (deg(Math.atan2(y, x)) + 360) % 360;
}

const MATA_ANGIN = [
  "Utara",
  "Timur Laut",
  "Timur",
  "Tenggara",
  "Selatan",
  "Barat Daya",
  "Barat",
  "Barat Laut",
];

export function namaArah(derajat: number): string {
  return MATA_ANGIN[Math.round(derajat / 45) % 8];
}

export function formatJarak(meter: number): string {
  if (meter < 1000) return `${Math.round(meter).toLocaleString("id-ID")} m`;
  const km = meter / 1000;
  return `${km.toLocaleString("id-ID", { maximumFractionDigits: km < 10 ? 2 : 1 })} km`;
}

/** Poligon lingkaran (GeoJSON ring) di sekitar titik — untuk area akurasi GPS. */
export function cincinLingkaran(pusat: Titik, radiusM: number, n = 48): [number, number][] {
  const ring: [number, number][] = [];
  const dLat = radiusM / 111320;
  const dLng = radiusM / (111320 * Math.cos(rad(pusat.lat)) || 1);
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * 2 * Math.PI;
    ring.push([pusat.lng + dLng * Math.cos(t), pusat.lat + dLat * Math.sin(t)]);
  }
  return ring;
}
