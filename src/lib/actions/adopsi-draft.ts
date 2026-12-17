"use server";

import { requireAdminLevel, requireUser } from "@/lib/guard";
import { apiPost } from "@/lib/api";
import { bacaDraft, hapusDraftBerkas, tulisDraft, type DraftAdopsi, type ModeDraft } from "@/lib/adopsi-draft";

// Mode "self": mitra diambil dari sesi (bukan dari klien) agar mitra tidak
// bisa membaca/menimpa draft mitra lain. Mode "admin": admin level ≥ 1.
async function tentukanMitra(mode: ModeDraft, mitraIdKlien: number): Promise<{ mitraId: number; olehId: number; olehNama: string }> {
  if (mode === "admin") {
    const s = await requireAdminLevel();
    const mitraId = Math.trunc(Number(mitraIdKlien));
    if (!mitraId) throw new Error("Mitra tidak valid");
    return { mitraId, olehId: s.userId, olehNama: s.name ?? "" };
  }
  const s = await requireUser();
  let mitraId = Number(s.mitraId) || 0;
  if (!mitraId) {
    const info = await apiPost<{ value?: number; mitra?: { id: number } }>("mitramyinfo", { idmember: s.userId });
    mitraId = Number(info.value) === 200 ? Number(info.mitra?.id) : 0;
  }
  if (!mitraId) throw new Error("Akun ini bukan akun mitra");
  return { mitraId, olehId: s.userId, olehNama: s.name ?? "" };
}

export async function ambilDraftAdopsi(mode: ModeDraft, mitraId: number): Promise<DraftAdopsi | null> {
  const m = await tentukanMitra(mode, mitraId);
  return bacaDraft(mode, m.mitraId);
}

export async function simpanDraftAdopsi(
  mode: ModeDraft,
  mitraId: number,
  data: Pick<DraftAdopsi, "programId" | "adopters" | "chosen" | "draft">,
): Promise<{ ok: true; savedAt: number } | { ok: false; pesan: string }> {
  try {
    const m = await tentukanMitra(mode, mitraId);
    const savedAt = Date.now();
    await tulisDraft(mode, m.mitraId, {
      programId: Math.trunc(Number(data.programId)) || 0,
      adopters: Array.isArray(data.adopters) ? data.adopters : [],
      chosen: data.chosen && typeof data.chosen === "object" ? data.chosen : {},
      draft: data.draft && typeof data.draft === "object" ? data.draft : {},
      savedAt,
      olehId: m.olehId,
      olehNama: m.olehNama,
    });
    return { ok: true, savedAt };
  } catch (e) {
    return { ok: false, pesan: e instanceof Error ? e.message : "Gagal menyimpan draft" };
  }
}

export async function hapusDraftAdopsi(mode: ModeDraft, mitraId: number): Promise<void> {
  const m = await tentukanMitra(mode, mitraId);
  await hapusDraftBerkas(mode, m.mitraId);
}
