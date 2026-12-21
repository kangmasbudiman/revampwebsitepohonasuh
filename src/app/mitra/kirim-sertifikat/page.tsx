import { requireUser } from "@/lib/guard";
import { apiPost } from "@/lib/api";
import KirimSertifikatForm from "@/components/mitra/kirim-sertifikat-form";
import { Send } from "lucide-react";

export const metadata = { title: "Kirim Sertifikat | Pohon Asuh" };

export default async function MitraKirimSertifikatPage() {
  const session = await requireUser();
  let adopsi: Record<string, unknown>[] = [];
  try {
    adopsi = await apiPost<Record<string, unknown>[]>("mitramyadopsi", { idmember: session.userId });
  } catch {
    adopsi = [];
  }
  const sertifikat = adopsi
    .map((a) => ({
      certnum: String(a.certnum ?? "").trim(),
      nama: String(a.nama ?? ""),
      idpohon: String(a.idpohon ?? ""),
    }))
    .filter((a) => a.certnum);

  return (
    <main className="w-full px-6 py-8 lg:px-8">
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-night-800">
          <Send className="h-5 w-5" />
        </span>
        <div>
          <h1 className="text-2xl font-bold pa-hgrad">Kirim Sertifikat via Email</h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Kirim sertifikat dari Pohon Asuh ke email penerima, lengkap dengan ucapan organisasi,
            pesan khusus, dan kartu ucapan versi Anda (opsional).
          </p>
        </div>
      </div>

      <div className="mt-6 max-w-3xl rounded-2xl border border-emerald-100 pa-card p-6 shadow-sm dark:border-night-700">
        <KirimSertifikatForm sertifikat={sertifikat} />
      </div>
    </main>
  );
}
