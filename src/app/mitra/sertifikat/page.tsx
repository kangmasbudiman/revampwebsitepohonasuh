import { requireUser } from "@/lib/guard";
import { apiGet, apiPost } from "@/lib/api";
import SertifikatMitraView, { type AdopsiRow } from "@/components/mitra/sertifikat-mitra-view";

export const metadata = { title: "Sertifikat Mitra" };

export default async function MitraSertifikatPage(props: PageProps<"/mitra/sertifikat">) {
  const session = await requireUser();
  const sp = await props.searchParams;

  let adopsi: AdopsiRow[] = [];
  let gagalMuat = false;
  try {
    adopsi = await apiPost<AdopsiRow[]>("mitramyadopsi", { idmember: session.userId });
    if (!Array.isArray(adopsi)) adopsi = [];
  } catch {
    gagalMuat = true;
  }

  const namaProgram = new Map<number, string>();
  if (session.mitraId) {
    try {
      const prows = await apiGet<Record<string, unknown>[]>(`programmitralist?mitra_id=${session.mitraId}`);
      for (const p of Array.isArray(prows) ? prows : []) {
        const id = Number(p.id);
        if (id) namaProgram.set(id, String(p.nama ?? `Program #${id}`));
      }
    } catch {
      /* filter program tetap jalan tanpa nama */
    }
  }

  return <SertifikatMitraView adopsi={adopsi} namaProgram={namaProgram} gagalMuat={gagalMuat} searchParams={sp} />;
}
