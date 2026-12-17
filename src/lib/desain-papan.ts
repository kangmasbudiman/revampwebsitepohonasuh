import { apiGet, mapMitra, mapProgramMitra, mapTaggingTemplate, taggingTemplateUrl, type ApiOrderRow } from "@/lib/api";

// Desain papan tagging per order — dipakai halaman papan & unduh massal
// petugas, agar sama dengan desain yang dipilih mitra di Desain Tagging.
//
// Endpoint order petugas (ordercustomerbypengurus) TIDAK mengirim mitra_id /
// program_id, jadi dulu papan order mitra selalu memakai desain standar.
// Keduanya dilengkapi dari ordercustomer (order proses 1–3, per id
// data_adopsi). adopsilist tidak dipakai: program_id-nya selalu null.
//
// Urutan: desain program → desain mitra → (order non-mitra) desain global
// aktif admin → standar.

const STANDAR = "/images/papan-taging.png";

type Mentah = Record<string, unknown>[];

function petaMitraProgram(rows: Mentah) {
  const m = new Map<number, { mitraId: number | null; programId: number | null }>();
  for (const r of rows) {
    const mitraId = Number(r.mitra_id) || null;
    const programId = Number(r.program_id) || null;
    if (mitraId || programId) m.set(Number(r.id), { mitraId, programId });
  }
  return m;
}

/** Lengkapi mitraId/programId order dari ordercustomer bila kosong. */
export async function lengkapiMitraOrder(orders: ApiOrderRow[]): Promise<ApiOrderRow[]> {
  if (orders.every((o) => o.mitraId && o.programId)) return orders;
  const peta = petaMitraProgram(await apiGet<Mentah>("ordercustomer").catch(() => [] as Mentah));
  return orders.map((o) => {
    const x = peta.get(o.id);
    return x ? { ...o, mitraId: o.mitraId ?? x.mitraId, programId: o.programId ?? x.programId } : o;
  });
}

const custom = (file?: string | null) =>
  file && file !== STANDAR ? taggingTemplateUrl(file) : null;

/** Peta id order → URL latar papan (null = desain standar bawaan). */
export async function desainPapanOrders(orders: ApiOrderRow[]): Promise<Record<number, string | null>> {
  const lengkap = await lengkapiMitraOrder(orders);
  const mitraIds = [...new Set(lengkap.map((o) => o.mitraId).filter((x): x is number => !!x))];

  const [globalDesign, mitras, programPerMitra] = await Promise.all([
    apiGet<Record<string, unknown> | null>("taggingtemplateaktif")
      .then((a) => (a ? mapTaggingTemplate(a).imageUrl : null))
      .catch(() => null),
    mitraIds.length
      ? apiGet<Record<string, unknown>[]>("mitralist").then((r) => r.map(mapMitra)).catch(() => [])
      : Promise.resolve([]),
    Promise.all(
      mitraIds.map(async (id) => {
        const rows = await apiGet<Record<string, unknown>[]>(`programmitralist?mitra_id=${id}`).catch(() => []);
        return (Array.isArray(rows) ? rows : []).map(mapProgramMitra);
      }),
    ).then((l) => l.flat()),
  ]);

  const hasil: Record<number, string | null> = {};
  for (const o of lengkap) {
    let url: string | null = null;
    if (o.mitraId) {
      const p = o.programId ? programPerMitra.find((x) => x.id === o.programId) : undefined;
      const m = mitras.find((x) => x.id === o.mitraId);
      url = custom(p?.taggingTemplate) ?? custom(m?.taggingTemplate);
    } else {
      url = globalDesign || null;
    }
    hasil[o.id] = url;
  }
  return hasil;
}
