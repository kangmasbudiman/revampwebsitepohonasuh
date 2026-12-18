"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdminLevel } from "@/lib/guard";
import { apiPostAny } from "@/lib/api";

type Res = { value?: string | number; pesan?: string };

const kunci = () => ({ "X-Admin-Key": process.env.ADMIN_API_KEY ?? "" });

function kodeInvoice(raw: FormDataEntryValue | null): string {
  return String(raw ?? "").trim().replace(/^#/, "");
}

function revalidateSemua(kode?: string) {
  revalidatePath("/admin/invoice");
  revalidatePath("/admin/persetujuan-hapus");
  revalidatePath("/admin/audit-log");
  if (kode) revalidatePath(`/admin/invoice/${kode}`);
}

async function kirim(path: string, data: Record<string, string | number>): Promise<Res> {
  try {
    return await apiPostAny<Res>(path, data, kunci());
  } catch (e) {
    return { value: 500, pesan: e instanceof Error && e.message ? e.message : "Gagal menghubungi server." };
  }
}

/** Admin mengajukan penghapusan invoice — eksekusi menunggu admin lain. */
export async function ajukanHapusInvoice(formData: FormData) {
  const session = await requireAdminLevel();
  const kode = kodeInvoice(formData.get("invoice"));
  const alasan = String(formData.get("alasan") ?? "").trim();
  const balik = `/admin/invoice/${encodeURIComponent(kode)}`;
  if (!kode) redirect("/admin/invoice");
  if (alasan.length < 10) redirect(`${balik}?error=${encodeURIComponent("Alasan wajib diisi minimal 10 karakter.")}`);

  const res = await kirim("ajukanhapusinvoice", {
    invoice: `#${kode}`,
    alasan,
    idadmin: session.userId,
    idmember: session.userId,
  });
  if (Number(res.value) !== 200) redirect(`${balik}?error=${encodeURIComponent(res.pesan ?? "Gagal mengajukan penghapusan.")}`);
  revalidateSemua(kode);
  redirect(`${balik}?diajukan=1`);
}

/** Pengaju membatalkan pengajuannya sendiri selama belum diputuskan. */
export async function batalkanPengajuanHapus(formData: FormData) {
  const session = await requireAdminLevel();
  const id = Number(formData.get("id"));
  const kembali = String(formData.get("kembali") ?? "/admin/persetujuan-hapus");
  const tujuan = kembali.startsWith("/admin/") ? kembali : "/admin/persetujuan-hapus";
  const res = await kirim("batalkanpengajuanhapus", { id, idadmin: session.userId, idmember: session.userId });
  const sep = tujuan.includes("?") ? "&" : "?";
  if (Number(res.value) !== 200) redirect(`${tujuan}${sep}error=${encodeURIComponent(res.pesan ?? "Gagal membatalkan pengajuan.")}`);
  revalidateSemua(kodeInvoice(formData.get("invoice")));
  redirect(`${tujuan}${sep}dibatalkan=1`);
}

/** Admin lain menyetujui (eksekusi hapus) atau menolak pengajuan. */
export async function putuskanHapusInvoice(formData: FormData) {
  const session = await requireAdminLevel();
  const id = Number(formData.get("id"));
  const keputusan = String(formData.get("keputusan") ?? "");
  const catatan = String(formData.get("catatan") ?? "").trim();
  if (keputusan === "tolak" && catatan.length < 5) {
    redirect(`/admin/persetujuan-hapus?error=${encodeURIComponent("Alasan penolakan wajib diisi.")}`);
  }
  const res = await kirim("putuskanhapusinvoice", {
    id,
    keputusan,
    catatan,
    idadmin: session.userId,
    idmember: session.userId,
  });
  if (Number(res.value) !== 200) {
    redirect(`/admin/persetujuan-hapus?error=${encodeURIComponent(res.pesan ?? "Gagal memproses pengajuan.")}`);
  }
  revalidateSemua(kodeInvoice(formData.get("invoice")));
  revalidatePath("/admin/adopsi");
  revalidatePath("/admin/verifikasi");
  redirect(`/admin/persetujuan-hapus?tab=riwayat&${keputusan === "setuju" ? "disetujui" : "ditolak"}=1`);
}
