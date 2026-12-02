"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/guard";
import { apiGet, apiPost, apiPostForm } from "@/lib/api";

export type MitraSertifikatState = { ok?: boolean; pesan?: string };

export type DesainSertifikat = {
  id?: number;
  logo_url: string | null;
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

  let pesan = "Desain tersimpan, menunggu persetujuan admin.";
  try {
    const res = await apiPostForm<{ value?: string | number; pesan?: string }>(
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
  try {
    const res = await apiPost<{ value?: string | number; pesan?: string }>(
      "mitrasertifikat/kirim",
      {
        idmember: session.userId,
        certnum,
        to_email: toEmail,
        to_name: toName,
        pesan,
      },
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
