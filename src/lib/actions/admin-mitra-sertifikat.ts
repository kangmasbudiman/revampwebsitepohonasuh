"use server";

import { revalidatePath } from "next/cache";
import { requireAdminLevel } from "@/lib/guard";
import { apiPost, apiPostAny } from "@/lib/api";

const headers = () => ({ "X-Admin-Key": process.env.ADMIN_API_KEY ?? "" });

export async function statusDesainSertifikat(formData: FormData) {
  const session = await requireAdminLevel();
  const id = Number(formData.get("id"));
  const status = String(formData.get("status") ?? "");
  if (!id || !["approved", "rejected"].includes(status)) return;
  try {
    await apiPost(
      "admin/mitrasertifikat/status",
      { id, status, iduser: session.userId },
      headers(),
    );
  } catch {
    // daftar akan dimuat ulang
  }
  revalidatePath("/admin/mitra-sertifikat");
  revalidatePath("/mitra/desain-sertifikat");
}

export type BatasEmailState = { ok?: boolean; pesan?: string };

// Batas email sertifikat per hari: default untuk semua mitra, atau batas
// khusus satu mitra (kosong = ikut default). Validasi akhir di backend.
export async function simpanBatasEmail(
  _prev: BatasEmailState,
  formData: FormData,
): Promise<BatasEmailState> {
  const session = await requireAdminLevel();
  const jenis = String(formData.get("jenis") ?? "");
  const nilai = String(formData.get("batas") ?? "").trim();
  if (nilai !== "" && !/^\d+$/.test(nilai)) return { ok: false, pesan: "Isi dengan angka bulat." };

  let data: Record<string, string | number>;
  if (jenis === "default") {
    if (nilai === "") return { ok: false, pesan: "Batas default wajib diisi." };
    data = { batas_default: nilai, iduser: session.userId };
  } else {
    const id = Number(formData.get("id"));
    if (!id) return { ok: false, pesan: "Data mitra tidak valid." };
    data = { id, batas: nilai, iduser: session.userId };
  }
  try {
    const res = await apiPostAny<{ value?: string | number; pesan?: string }>(
      "admin/mitrasertifikat/batas",
      data,
      headers(),
    );
    if (Number(res.value) !== 200) return { ok: false, pesan: res.pesan ?? "Gagal menyimpan." };
    revalidatePath("/admin/mitra-sertifikat");
    revalidatePath("/mitra/kirim-sertifikat");
    return { ok: true, pesan: res.pesan ?? "Tersimpan." };
  } catch {
    return { ok: false, pesan: "Tidak dapat menghubungi server." };
  }
}
