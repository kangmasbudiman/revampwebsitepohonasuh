import { requireUser } from "@/lib/guard";
import { apiGet, apiPost } from "@/lib/api";
import KirimSertifikatMassal, {
  type PenerimaSertifikat,
  type StatusDesain,
  type KuotaEmail,
} from "@/components/mitra/kirim-sertifikat-massal";
import { Send } from "lucide-react";

export const metadata = { title: "Kirim Sertifikat | Pohon Asuh" };

export default async function MitraKirimSertifikatPage() {
  const session = await requireUser();
  let adopsi: Record<string, unknown>[] = [];
  let program: Record<string, unknown>[] = [];
  try {
    adopsi = await apiPost<Record<string, unknown>[]>("mitramyadopsi", { idmember: session.userId });
  } catch {
    adopsi = [];
  }
  if (session.mitraId) {
    try {
      program = await apiGet<Record<string, unknown>[]>(`programmitralist?mitra_id=${session.mitraId}`);
    } catch {
      program = [];
    }
  }
  // Status desain sertifikat — email hanya bisa dikirim bila sudah disetujui
  // admin. "unknown" bila gagal dimuat (backend tetap memeriksa saat kirim).
  let statusDesain: StatusDesain = "unknown";
  try {
    const res = await apiGet<{ value?: string | number; data?: { status?: string } | null }>(
      `mitrasertifikatdesignget?idmember=${session.userId}`,
    );
    const st = res.data?.status;
    statusDesain = !res.data ? "none" : st === "approved" || st === "pending" || st === "rejected" ? st : "pending";
  } catch {
    statusDesain = "unknown";
  }
  // Kuota email sertifikat hari ini (batas diatur admin).
  let kuota: KuotaEmail | null = null;
  try {
    const res = await apiGet<{ value?: string | number; data?: KuotaEmail }>(
      `mitrasertifikat/kuota?idmember=${session.userId}`,
    );
    if (Number(res.value) === 200 && res.data) kuota = res.data;
  } catch {
    kuota = null;
  }
  const namaProgram = new Map(program.map((p) => [Number(p.id), String(p.nama ?? "")]));

  // Satu sertifikat bisa mencakup beberapa pohon (satu lembar per lokasi &
  // penerima) — kelompokkan per nomor sertifikat.
  const perSertifikat = new Map<string, PenerimaSertifikat>();
  for (const a of Array.isArray(adopsi) ? adopsi : []) {
    const certnum = String(a.certnum ?? "").trim();
    if (!certnum) continue;
    const ada = perSertifikat.get(certnum);
    const idpohon = String(a.idpohon ?? "");
    if (ada) {
      if (idpohon && !ada.pohon.includes(idpohon)) ada.pohon.push(idpohon);
      continue;
    }
    const programId = Number(a.program_id) || 0;
    perSertifikat.set(certnum, {
      certnum,
      nama: String(a.nama_sertifikat || a.nama || "").trim(),
      email: String(a.email ?? "").trim(),
      pohon: idpohon ? [idpohon] : [],
      program: programId ? namaProgram.get(programId) || `Program #${programId}` : "",
    });
  }
  const penerima = [...perSertifikat.values()].sort((x, y) =>
    x.certnum.localeCompare(y.certnum, "id", { numeric: true }),
  );

  return (
    <main className="w-full px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-night-800">
          <Send className="h-5 w-5" />
        </span>
        <div>
          <h1 className="text-2xl font-bold pa-hgrad">Kirim Sertifikat via Email</h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Pilih satu, beberapa, atau semua pengadopsi lalu kirim sekaligus. Pesan bisa menyebut nama
            tiap pengadopsi otomatis, dan tiap penerima boleh diberi kartu ucapan versi Anda (opsional).
          </p>
        </div>
      </div>

      <KirimSertifikatMassal penerima={penerima} statusDesain={statusDesain} kuota={kuota} />
    </main>
  );
}
