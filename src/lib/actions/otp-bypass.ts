"use server";

import { redirect } from "next/navigation";
import { requireAdminLevel } from "@/lib/guard";
import { apiGet, mapMembers, mapMitra } from "@/lib/api";
import { aktifkanBypassOtp, matikanBypassOtp } from "@/lib/otp-bypass";

const DURASI_HARI = new Set(["1", "7", "30", "0"]);

const HALAMAN_KEMBALI = new Set(["/admin/user", "/admin/mitra"]);

// Nyalakan / matikan bypass OTP login untuk satu akun admin, petugas, atau mitra.
export async function aturBypassOtp(formData: FormData): Promise<void> {
  const session = await requireAdminLevel();

  // Kembali ke halaman asal (Kelola User / Mitra Adopsi) — hanya dari daftar tetap.
  const asal = String(formData.get("kembali") ?? "");
  const halaman = HALAMAN_KEMBALI.has(asal) ? asal : "/admin/user";
  const kembali: (param: "updated" | "error", pesan: string) => never = (param, pesan) =>
    redirect(`${halaman}?${param}=${encodeURIComponent(pesan)}`);

  const userId = Number(formData.get("idmember"));
  const mode = String(formData.get("mode") ?? "");
  const durasi = String(formData.get("durasi") ?? "");
  if (!Number.isInteger(userId) || userId <= 0) kembali("error", "Akun tidak valid.");

  if (mode === "mati") {
    try {
      await matikanBypassOtp(userId);
    } catch {
      kembali("error", "Gagal menyimpan pengaturan bypass OTP.");
    }
    const nama = String(formData.get("nama") ?? "akun ini");
    kembali("updated", `Bypass OTP untuk ${nama} dimatikan — login kembali wajib kode OTP.`);
  }

  if (mode !== "aktif" || !DURASI_HARI.has(durasi)) kembali("error", "Pilih masa berlaku bypass.");

  // Nama & email diambil dari backend, bukan dari form.
  let akun: { name: string; emaile: string; admin: number } | undefined;
  let mitraAkunIds = new Set<number>();
  try {
    const [members, mitras] = await Promise.all([
      apiGet<Record<string, unknown>[]>("getmembers").then(mapMembers),
      apiGet<Record<string, unknown>[]>("mitralist")
        .then((r) => r.map(mapMitra))
        .catch(() => []),
    ]);
    akun = members.find((m) => m.id === userId);
    mitraAkunIds = new Set(mitras.flatMap((m) => (m.akun ? [m.akun.id] : [])));
  } catch {
    kembali("error", "Tidak dapat menghubungi server.");
  }
  if (!akun) kembali("error", "Akun tidak ditemukan.");
  if (akun.admin < 1 && !mitraAkunIds.has(userId)) {
    kembali("error", "Bypass OTP hanya untuk akun admin, petugas, atau mitra — akun pengadopsi memang tidak memakai OTP.");
  }

  const hari = Number(durasi);
  const now = Date.now();
  try {
    await aktifkanBypassOtp({
      userId,
      nama: akun.name,
      email: akun.emaile,
      sampai: hari === 0 ? null : now + hari * 24 * 60 * 60 * 1000,
      dibuat: now,
      olehId: session.userId,
      olehNama: session.name,
    });
  } catch {
    kembali("error", "Gagal menyimpan pengaturan bypass OTP.");
  }
  kembali(
    "updated",
    `Bypass OTP untuk ${akun.name} aktif ${hari === 0 ? "tanpa batas waktu" : `selama ${hari} hari`} — login tanpa kode OTP.`,
  );
}
