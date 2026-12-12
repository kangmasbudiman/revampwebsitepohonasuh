import { apiGet, mapDesa, type ApiDesa } from "@/lib/api";

// Filter `desa` API pohonmapall mencocokkan kolom data_pohon.desa secara
// persis, padahal sebagian lokasi menyimpan pohonnya dengan nama desa
// ("Long Pada") dan sebagian dengan label slug ("longlake", "airtenam").
// Dropdown admin memakai nama desa → bila nama tak menghasilkan pohon,
// pakai label lokasi itu.
export async function desaUntukApi(desa: string, desaList?: ApiDesa[]): Promise<string> {
  if (!desa) return desa;
  let daftar = desaList;
  if (!daftar) {
    try {
      daftar = (await apiGet<Record<string, unknown>[]>("getdesa")).map(mapDesa);
    } catch {
      return desa;
    }
  }
  const label = daftar.find((d) => d.name === desa)?.label?.trim();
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
