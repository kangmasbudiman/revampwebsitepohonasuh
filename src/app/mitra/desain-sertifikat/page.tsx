import { requireUser } from "@/lib/guard";
import { apiGet, mapTemplatesertifikatList } from "@/lib/api";
import { ambilDesainSertifikat } from "@/lib/actions/mitra-sertifikat";
import DesainSertifikatForm from "@/components/mitra/desain-sertifikat-form";
import { Award } from "lucide-react";

export const metadata = { title: "Desain Sertifikat | Pohon Asuh" };

const STATUS: Record<string, { label: string; cls: string }> = {
  pending: { label: "Menunggu persetujuan admin", cls: "bg-amber-100 text-amber-700" },
  approved: { label: "Disetujui & aktif", cls: "bg-emerald-100 text-emerald-700" },
  rejected: { label: "Ditolak admin", cls: "bg-red-100 text-red-700" },
};

export default async function MitraDesainSertifikatPage() {
  await requireUser();
  const design = await ambilDesainSertifikat();
  const status = design?.status ? STATUS[design.status] : null;
  // Latar standar = template utama aktif (sama seperti halaman sertifikat).
  let latarBawaan = "/images/sertifikat/bg.png";
  try {
    const tpl = mapTemplatesertifikatList(await apiGet<Record<string, unknown>[]>("templatelist")).find(
      (t) => t.aktif && t.utama,
    );
    if (tpl?.imageUrl) latarBawaan = tpl.imageUrl;
  } catch {
    // pakai bawaan
  }

  return (
    <main className="w-full px-6 py-8 lg:px-8">
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-night-800">
          <Award className="h-5 w-5" />
        </span>
        <div>
          <h1 className="text-2xl font-bold pa-hgrad">Desain Sertifikat</h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Tambahkan logo, ucapan, dan (opsional) latar sertifikat versi organisasi Anda. Desain akan
            ditinjau admin sebelum dipakai.
          </p>
        </div>
      </div>

      <section className="mt-6 rounded-2xl border border-emerald-100 pa-card p-5 shadow-sm dark:border-night-700">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-emerald-950 dark:text-white">Identitas & Desain Sertifikat</h2>
          {status && (
            <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${status.cls}`}>{status.label}</span>
          )}
        </div>
        <DesainSertifikatForm
          nama={design?.nama_organisasi ?? ""}
          ucapan={design?.ucapan ?? ""}
          logoUrl={design?.logo_url ?? null}
          latarUrl={design?.latar_url ?? null}
          logoPosisi={
            design?.logo_x != null && design?.logo_y != null && design?.logo_w != null
              ? { x: Number(design.logo_x), y: Number(design.logo_y), w: Number(design.logo_w) }
              : null
          }
          latarBawaan={latarBawaan}
        />
      </section>
    </main>
  );
}
