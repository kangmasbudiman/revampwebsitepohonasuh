"use server";

import { requireUser } from "@/lib/guard";
import { apiPost, mapGlobalSearch, EMPTY_GLOBAL_SEARCH, type ApiGlobalSearch } from "@/lib/api";

// Pencarian global top bar admin. Gagal koneksi → hasil kosong, bukan
// error — dialog cukup menampilkan "tidak ada hasil".
export async function searchGlobal(q: string): Promise<ApiGlobalSearch> {
  const session = await requireUser();
  if (session.role !== "ADMIN" && !session.mitraId) return EMPTY_GLOBAL_SEARCH;
  try {
    return mapGlobalSearch(
      await apiPost<Record<string, unknown>>("globalsearch", {
        q,
        idmember: session.mitraId ? session.userId : undefined,
      }),
    );
  } catch {
    return EMPTY_GLOBAL_SEARCH;
  }
}
