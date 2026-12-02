import { requireUser } from "@/lib/guard";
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

  return (
    <main className="w-full px-6 py-8 lg:px-8">
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-night-800">
          <Award className="h-5 w-5" />
        </span>
        <div>
          <h1 className="text-2xl font-bold pa-hgrad">Desain Sertifikat</h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Tambahkan logo organisasi dan ucapan pada sertifikat adopsi program Anda. Desain akan
            ditinjau admin sebelum dipakai.
          </p>
        </div>
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-3">
        <section className="rounded-2xl border border-emerald-100 pa-card p-5 shadow-sm dark:border-night-700 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-emerald-950 dark:text-white">Identitas Sertifikat</h2>
            {status && (
              <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${status.cls}`}>
                {status.label}
              </span>
            )}
          </div>
          <DesainSertifikatForm
            nama={design?.nama_organisasi ?? ""}
            ucapan={design?.ucapan ?? ""}
            logoUrl={design?.logo_url ?? null}
          />
        </section>

        <aside className="rounded-2xl border border-emerald-100 bg-emerald-50/40 p-5 dark:border-night-700 dark:bg-night-900/40">
          <h2 className="text-sm font-bold text-emerald-950 dark:text-white">Pratinjau logo</h2>
          <div className="mt-4 flex h-36 items-center justify-center rounded-xl border border-emerald-100 bg-white dark:border-night-700 dark:bg-night-950">
            {design?.logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={design.logo_url} alt="Logo organisasi" className="h-24 w-auto max-w-[80%] object-contain" />
            ) : (
              <span className="text-3xl">🏢</span>
            )}
          </div>
          <p className="mt-3 text-xs text-zinc-600 dark:text-zinc-400">
            {design?.nama_organisasi || "Nama organisasi belum diisi"}
          </p>
          <p className="mt-1 text-[11px] italic text-zinc-500">
            {design?.ucapan || "Ucapan Anda akan tampil di sertifikat."}
          </p>
        </aside>
      </div>
    </main>
  );
}
