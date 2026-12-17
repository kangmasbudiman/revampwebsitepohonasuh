import { mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

// Draft Input Adopsi Mitra — disimpan di server (folder data/, volume Docker
// ./data:/app/data) agar bisa dibuka dari perangkat/browser mana pun. Dulu
// hanya di localStorage browser. Satu berkas per (mode, mitra):
// mode "self" = diisi akun mitra, "admin" = diisi admin atas nama mitra.

export type ModeDraft = "self" | "admin";

export type DraftAdopsi = {
  programId: number;
  adopters: unknown[];
  chosen: Record<string, string[]>;
  draft: Record<string, unknown>;
  savedAt: number; // epoch ms
  olehId: number;
  olehNama: string;
};

const DIR = path.join(process.cwd(), "data", "adopsi-draft");
const MAKS_BYTE = 1_000_000;

const berkas = (mode: ModeDraft, mitraId: number) => path.join(DIR, `${mode}-${Math.trunc(mitraId)}.json`);

export async function bacaDraft(mode: ModeDraft, mitraId: number): Promise<DraftAdopsi | null> {
  try {
    const d = JSON.parse(await readFile(berkas(mode, mitraId), "utf8"));
    return d && typeof d === "object" ? (d as DraftAdopsi) : null;
  } catch {
    return null;
  }
}

export async function tulisDraft(mode: ModeDraft, mitraId: number, d: DraftAdopsi) {
  const isi = JSON.stringify(d);
  if (isi.length > MAKS_BYTE) throw new Error("Draft terlalu besar");
  await mkdir(DIR, { recursive: true });
  const f = berkas(mode, mitraId);
  const tmp = `${f}.${process.pid}.${Date.now()}.tmp`;
  await writeFile(tmp, isi, "utf8");
  await rename(tmp, f);
}

export async function hapusDraftBerkas(mode: ModeDraft, mitraId: number) {
  await unlink(berkas(mode, mitraId)).catch(() => {});
}
