import Image from "next/image";
import { apiGet } from "@/lib/api";
import { requireAdminLevel } from "@/lib/guard";
import { statusDesainSertifikat } from "@/lib/actions/admin-mitra-sertifikat";
import { Check, X } from "lucide-react";
import PratinjauLatarSertifikat from "@/components/mitra/pratinjau-latar-sertifikat";

export const metadata = { title: "Persetujuan Sertifikat Mitra" };

type Design = {
  id: number;
  mitra_id: number;
  nama_mitra: string | null;
  logo_url: string | null;
  latar_url?: string | null;
  nama_organisasi: string | null;
  ucapan: string | null;
  status: string;
  approved_at: string | null;
  created_at: string;
};

export default async function AdminMitraSertifikatPage() {
  await requireAdminLevel();
  let rows: Design[] = [];
  try {
    const res = await apiGet<{ value?: string | number; data?: Design[] }>("admin/mitrasertifikat", {
      "X-Admin-Key": process.env.ADMIN_API_KEY ?? "",
    });
    rows = Array.isArray(res.data) ? res.data : [];
  } catch {
    rows = [];
  }

  return (
    <main className="w-full px-6 py-8 lg:px-10">
      <h1 className="text-2xl font-bold pa-hgrad">Persetujuan Sertifikat Mitra</h1>
      <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
        Tinjau logo dan ucapan mitra sebelum dipakai pada sertifikat.
      </p>

      <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {rows.map((d) => (
          <section key={d.id} className="rounded-2xl border border-emerald-100 pa-card p-5 shadow-sm dark:border-night-700">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-emerald-950 dark:text-white">{d.nama_organisasi || "—"}</p>
                <p className="text-[11px] text-zinc-400">Mitra: {d.nama_mitra ?? `#${d.mitra_id}`}</p>
              </div>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  d.status === "approved"
                    ? "bg-emerald-100 text-emerald-700"
                    : d.status === "rejected"
                      ? "bg-red-100 text-red-700"
                      : "bg-amber-100 text-amber-700"
                }`}
              >
                {d.status}
              </span>
            </div>
            <div className="mt-4 flex h-28 items-center justify-center rounded-xl border border-emerald-50 bg-white dark:border-night-800 dark:bg-night-950">
              {d.logo_url ? (
                <Image src={d.logo_url} alt={`Logo ${d.nama_organisasi}`} width={120} height={80} className="h-20 w-auto object-contain" />
              ) : (
                <span className="text-2xl">🏢</span>
              )}
            </div>
            <p className="mt-3 text-xs italic text-zinc-600 dark:text-zinc-300">{d.ucapan || "Tanpa ucapan"}</p>
            <div className="mt-3">
              <p className="mb-1 flex items-center justify-between text-[11px] font-semibold text-zinc-500">
                {d.latar_url ? "Latar sertifikat khusus" : "Latar: desain standar"}
                {d.latar_url && (
                  <a href={d.latar_url} target="_blank" rel="noopener noreferrer" className="font-normal text-emerald-700 underline">
                    Buka ukuran penuh
                  </a>
                )}
              </p>
              {d.latar_url && (
                <PratinjauLatarSertifikat
                  latarUrl={d.latar_url}
                  logoUrl={d.logo_url}
                  nama={d.nama_organisasi ?? ""}
                  ucapan={d.ucapan ?? ""}
                  tampilArea={false}
                />
              )}
            </div>
            <div className="mt-4 flex gap-2">
              <form action={statusDesainSertifikat}>
                <input type="hidden" name="id" value={d.id} />
                <input type="hidden" name="status" value="approved" />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  <Check className="h-3.5 w-3.5" /> Setujui
                </button>
              </form>
              <form action={statusDesainSertifikat}>
                <input type="hidden" name="id" value={d.id} />
                <input type="hidden" name="status" value="rejected" />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
                >
                  <X className="h-3.5 w-3.5" /> Tolak
                </button>
              </form>
            </div>
          </section>
        ))}
        {rows.length === 0 && (
          <p className="col-span-full rounded-2xl border border-dashed border-emerald-200 p-10 text-center text-sm text-zinc-500">
            Belum ada desain sertifikat mitra.
          </p>
        )}
      </div>
    </main>
  );
}
