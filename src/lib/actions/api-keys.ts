"use server";

import { revalidatePath } from "next/cache";
import { requireAdminLevel } from "@/lib/guard";
import { apiGet, apiPost } from "@/lib/api";

export type ApiKeyState = { token?: string; scopes?: string[]; expiresAt?: string | null; error?: string };

const headers = () => ({ "X-Admin-Key": process.env.ADMIN_API_KEY ?? "" });

export async function buatApiKey(_prev: ApiKeyState, formData: FormData): Promise<ApiKeyState> {
  const session = await requireAdminLevel();
  const nama = String(formData.get("nama") ?? "").trim();
  const scopes = formData.getAll("scopes").map(String).filter(Boolean);
  if (!nama || scopes.length === 0) {
    return { error: "Nama dan minimal satu scope wajib diisi." };
  }

  const body = new URLSearchParams();
  body.set("nama", nama);
  body.set("iduser", String(session.userId));
  body.set("expiry_days", String(formData.get("expiry_days") ?? 30));
  for (const s of scopes) body.append("scopes[]", s);

  try {
    const res = await fetch(
      `${process.env.API_BASE_URL}/api/admin/tokens`,
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded", ...headers() },
        body,
        cache: "no-store",
      },
    );
    const json = (await res.json()) as {
      value?: string | number;
      token?: string;
      scopes?: string[];
      expires_at?: string | null;
      pesan?: string;
    };
    if (Number(json.value) !== 200 || !json.token) {
      return { error: json.pesan ?? "Gagal membuat token." };
    }
    revalidatePath("/admin/api-keys");
    return { token: json.token, scopes: json.scopes ?? scopes, expiresAt: json.expires_at ?? null };
  } catch {
    return { error: "Gagal menghubungi server." };
  }
}

export async function revokeApiKey(formData: FormData) {
  await requireAdminLevel();
  const id = Number(formData.get("id"));
  if (!id) return;
  try {
    await apiPost(
      "api/admin/tokens/revoke",
      { id },
      headers(),
    );
  } catch {
    // biarkan halaman menampilkan daftar terbaru
  }
  revalidatePath("/admin/api-keys");
}
