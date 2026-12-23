"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/guard";
import { apiGet, apiPostFormLax } from "@/lib/api";

export type MitraSertifikatState = { ok?: boolean; pesan?: string };

export type DesainSertifikat = {
  id?: number;
  logo_url: string | null;
  latar_url?: string | null;
  logo_x?: number | null;
  logo_y?: number | null;
  logo_w?: number | null;
  nama_organisasi: string | null;
  ucapan: string | null;
  status: "pending" | "approved" | "rejected" | null;
};

export async function ambilDesainSertifikat(): Promise<DesainSertifikat | null> {
  const session = await requireUser();
  try {
    const res = await apiGet<{ value?: string | number; data?: DesainSertifikat | null }>(
      `mitrasertifikatdesignget?idmember=${session.userId}`,
    );
    return res.data ?? null;
  } catch {
    return null;
  }
}

export async function simpanDesainSertifikat(
  _prev: MitraSertifikatState,
  formData: FormData,
): Promise<MitraSertifikatState> {
  const session = await requireUser();
  const nama = String(formData.get("nama_organisasi") ?? "").trim();
  const ucapan = String(formData.get("ucapan") ?? "").trim();
  if (!nama) return { ok: false, pesan: "Nama organisasi wajib diisi." };
  if (ucapan.length > 200) return { ok: false, pesan: "Ucapan maksimal 200 karakter." };

  const fd = new FormData();
  fd.append("idmember", String(session.userId));
  fd.append("nama_organisasi", nama);
  fd.append("ucapan", ucapan);
  const logo = formData.get("logo");
  if (logo instanceof File && logo.size > 0) fd.append("logo", logo);
  // Latar sertifikat khusus mitra (opsional) — rasio & ukuran dicek ulang di backend.
  const latar = formData.get("latar");
  if (latar instanceof File && latar.size > 0) {
    if (latar.size > 3 * 1024 * 1024) return { ok: false, pesan: "Ukuran latar sertifikat maksimal 3 MB." };
    if (!["image/jpeg", "image/png", "image/webp"].includes(latar.type)) {
      return { ok: false, pesan: "Latar sertifikat harus berupa JPG, PNG, atau WebP." };
    }
    fd.append("latar", latar);
  }
  // Posisi logo (persen lembar) — dikirim hanya bila ketiganya angka valid.
  const pos = ["logo_x", "logo_y", "logo_w"].map((k) => Number(formData.get(k)));
  if (pos.every((v) => Number.isFinite(v)) && formData.get("logo_w")) {
    fd.append("logo_x", String(pos[0]));
    fd.append("logo_y", String(pos[1]));
    fd.append("logo_w", String(pos[2]));
  }
  if (formData.get("hapus_logo")) fd.append("hapus_logo", "1");
  if (formData.get("hapus_latar")) fd.append("hapus_latar", "1");

  let pesan = "Desain tersimpan, menunggu persetujuan admin.";
  try {
    const res = await apiPostFormLax<{ value?: string | number; pesan?: string }>(
      "mitrasertifikatdesignsimpan",
      fd,
    );
    if (Number(res.value) !== 200) {
      return { ok: false, pesan: res.pesan ?? "Gagal menyimpan desain." };
    }
    pesan = res.pesan ?? pesan;
  } catch {
    return { ok: false, pesan: "Tidak dapat menghubungi server." };
  }
  revalidatePath("/mitra/desain-sertifikat");
  return { ok: true, pesan };
}

const KARTU_MAX_BYTES = 5 * 1024 * 1024;
const KARTU_TIPE = ["image/jpeg", "image/png", "application/pdf"];

export async function kirimSertifikatMitra(
  _prev: MitraSertifikatState,
  formData: FormData,
): Promise<MitraSertifikatState> {
  const session = await requireUser();
  const certnum = String(formData.get("certnum") ?? "").trim();
  const toEmail = String(formData.get("to_email") ?? "").trim();
  const toName = String(formData.get("to_name") ?? "").trim();
  const pesan = String(formData.get("pesan") ?? "").trim();
  if (!certnum || !toEmail || !pesan) {
    return { ok: false, pesan: "Sertifikat, email tujuan, dan pesan wajib diisi." };
  }

  const fd = new FormData();
  fd.append("idmember", String(session.userId));
  fd.append("certnum", certnum);
  fd.append("to_email", toEmail);
  fd.append("to_name", toName);
  fd.append("pesan", pesan);
  // CC (opsional): maks 3 alamat, dipisah koma/spasi. Dicek ulang di backend.
  const cc = String(formData.get("cc") ?? "")
    .split(/[\s,;]+/)
    .filter(Boolean);
  if (cc.length > 3) return { ok: false, pesan: "CC maksimal 3 alamat email." };
  const ccSalah = cc.find((e) => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e));
  if (ccSalah) return { ok: false, pesan: `Email CC tidak valid: ${ccSalah}` };
  if (cc.length) fd.append("cc", cc.join(","));
  // Kartu ucapan versi mitra (opsional) — dilampirkan ke email, tidak disimpan.
  const kartu = formData.get("kartu");
  if (kartu instanceof File && kartu.size > 0) {
    if (kartu.size > KARTU_MAX_BYTES) return { ok: false, pesan: "Kartu ucapan maksimal 5 MB." };
    if (!KARTU_TIPE.includes(kartu.type)) {
      return { ok: false, pesan: "Kartu ucapan harus berupa JPG, PNG, atau PDF." };
    }
    fd.append("kartu", kartu);
  }

  try {
    const res = await apiPostFormLax<{ value?: string | number; pesan?: string }>(
      "mitrasertifikat/kirim",
      fd,
    );
    if (Number(res.value) !== 200) {
      return { ok: false, pesan: res.pesan ?? "Email gagal dikirim." };
    }
    revalidatePath("/admin/audit-log");
    return { ok: true, pesan: res.pesan ?? "Sertifikat terkirim." };
  } catch {
    return { ok: false, pesan: "Tidak dapat menghubungi server." };
  }
}
