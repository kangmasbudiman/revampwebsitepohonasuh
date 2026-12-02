"use server";

import { revalidatePath } from "next/cache";
import { requireAdminLevel } from "@/lib/guard";
import { apiPost } from "@/lib/api";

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
