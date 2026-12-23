import Image from "next/image";
import { apiGet, mapTemplatesertifikatList } from "@/lib/api";
import { requireAdminLevel } from "@/lib/guard";
import TombolStatusDesain from "@/components/admin/tombol-status-desain";
import PratinjauSertifikatBesar from "@/components/admin/pratinjau-sertifikat-besar";
import FormBatasEmail from "@/components/admin/form-batas-email";

export const metadata = { title: "Persetujuan Sertifikat Mitra" };

type Design = {
  id: number;
  mitra_id: number;
  nama_mitra: string | null;
  logo_url: string | null;
  latar_url?: string | null;
  logo_x?: number | string | null;
  logo_y?: number | string | null;
  logo_w?: number | string | null;
  nama_organisasi: string | null;
  ucapan: string | null;
  status: string;
  approved_at: string | null;
  created_at: string;
  batas_email_harian?: number | null;
  email_hari_ini?: number;
};

const STATUS: Record<string, { label: string; cls: string }> = {
  pending: { label: "Menunggu persetujuan", cls: "bg-amber-100 text-amber-700" },
  approved: { label: "Disetujui", cls: "bg-emerald-100 text-emerald-700" },
  rejected: { label: "Ditolak", cls: "bg-red-100 text-red-700" },
};

export default async function AdminMitraSertifikatPage() {
  await requireAdminLevel();
  let rows: Design[] = [];
  let batasDefault = 20;
  try {
    const res = await apiGet<{ value?: string | number; data?: Design[]; batas_default?: number }>(
      "admin/mitrasertifikat",
      { "X-Admin-Key": process.env.ADMIN_API_KEY ?? "" },
    );
    rows = Array.isArray(res.data) ? res.data : [];
    if (Number(res.batas_default) > 0) batasDefault = Number(res.batas_default);
  } catch {
    rows = [];
  }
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
    <main className="w-full px-6 py-8 lg:px-10">
      <h1 className="text-2xl font-bold pa-hgrad">Persetujuan Sertifikat Mitra</h1>
      <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
        Tinjau logo, ucapan, dan latar sertifikat mitra sebelum dipakai. Setiap kali mitra menyimpan
        perubahan, statusnya kembali menunggu persetujuan.
      </p>

      <section className="mt-6 rounded-2xl border border-emerald-100 pa-card p-5 shadow-sm dark:border-night-700">
        <h2 className="font-semibold text-emerald-950 dark:text-white">Batas email sertifikat per hari</h2>
        <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
          Jumlah email sertifikat yang boleh dikirim tiap mitra dalam sehari (dihitung ulang tiap tengah malam).
          Berlaku untuk semua mitra, kecuali mitra yang diberi batas khusus pada kartunya di bawah. Perhatikan
          juga kuota paket Resend, karena dipakai bersama email OTP dan invoice.
        </p>
        <div className="mt-3">
          <FormBatasEmail jenis="default" nilai={batasDefault} />
        </div>
      </section>

      <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {[...rows]
          .sort((a, b) => Number(b.status === "pending") - Number(a.status === "pending"))
          .map((d) => (
          <section key={d.id} className="rounded-2xl border border-emerald-100 pa-card p-5 shadow-sm dark:border-night-700">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-emerald-950 dark:text-white">{d.nama_organisasi || "—"}</p>
                <p className="text-[11px] text-zinc-400">Mitra: {d.nama_mitra ?? `#${d.mitra_id}`}</p>
              </div>
              <span
                className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${(STATUS[d.status] ?? STATUS.pending).cls}`}
              >
                {(STATUS[d.status] ?? STATUS.pending).label}
              </span>
            </div>
            <div className="mt-4 flex h-28 items-center justify-center rounded-xl border border-emerald-50 bg-white dark:border-night-800 dark:bg-night-950">
              {d.logo_url ? (
                <Image src={d.logo_url} alt={`Logo ${d.nama_organisasi}`} width={120} height={80} className="h-20 w-auto object-contain" />
              ) : (
                <span className="text-xs text-zinc-400">Tanpa logo</span>
              )}
            </div>
            <p className="mt-3 text-xs italic text-zinc-600 dark:text-zinc-300">{d.ucapan || "Tanpa ucapan"}</p>
            {!d.logo_url && !d.latar_url && (
              <p className="mt-2 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-800">
                Mitra belum mengunggah logo maupun latar — sertifikat hanya memakai desain standar dan nama
                organisasi.
              </p>
            )}
            <div className="mt-3">
              <p className="mb-1 flex items-center justify-between text-[11px] font-semibold text-zinc-500">
                {d.latar_url ? "Latar sertifikat khusus" : "Latar: desain standar"}
                {d.logo_w != null && " · posisi logo diatur mitra"}
                {d.latar_url && (
                  <a href={d.latar_url} target="_blank" rel="noopener noreferrer" className="font-normal text-emerald-700 underline">
                    Buka ukuran penuh
                  </a>
                )}
              </p>
              <PratinjauSertifikatBesar
                judul={d.nama_organisasi || d.nama_mitra || `Mitra #${d.mitra_id}`}
                latarUrl={d.latar_url || latarBawaan}
                logoUrl={d.logo_url}
                logoPos={
                  d.logo_x != null && d.logo_y != null && d.logo_w != null
                    ? { x: Number(d.logo_x), y: Number(d.logo_y), w: Number(d.logo_w) }
                    : null
                }
                nama={d.nama_organisasi ?? ""}
                ucapan={d.ucapan ?? ""}
              />
              <p className="mt-1 text-[10px] text-zinc-400">Klik pratinjau untuk melihat ukuran besar.</p>
            </div>
            <TombolStatusDesain id={d.id} status={d.status} />
            <div className="mt-4 border-t border-emerald-50 pt-3 dark:border-night-800">
              <p className="mb-1.5 flex flex-wrap items-center justify-between gap-1 text-[11px] font-semibold text-zinc-500">
                Batas email per hari
                <span className="font-normal">
                  Hari ini: {d.email_hari_ini ?? 0} / {d.batas_email_harian ?? batasDefault} terkirim
                  {d.batas_email_harian == null ? " (default)" : " (khusus)"}
                </span>
              </p>
              <FormBatasEmail
                key={`${d.id}-${d.batas_email_harian ?? "d"}`}
                jenis="mitra"
                id={d.id}
                nilai={d.batas_email_harian ?? null}
                bawaan={batasDefault}
              />
              <p className="mt-1 text-[10px] text-zinc-400">Kosongkan lalu simpan agar kembali mengikuti default. Isi 0 untuk menghentikan pengiriman mitra ini.</p>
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
