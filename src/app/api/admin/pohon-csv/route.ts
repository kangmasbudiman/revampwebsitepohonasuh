import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { apiGet, mapTrees, type ApiTree } from "@/lib/api";
import { bagianNamaFile, buatCsvPohon, namaMitraMap, tanggalFile } from "@/lib/pohon-csv";
import { desaUntukApi } from "@/lib/desa-filter";

// Ekspor CSV Kelola Pohon. Tabel admin paginasi server-side, jadi ekspor
// memutar seluruh halaman pohonmapall (maks 200/halaman di backend) dengan
// filter & urutan yang sama seperti tabel — bukan hanya halaman yang tampil.
const PER_PAGE = 200;

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN" || (session.level ?? 1) !== 1) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const p = req.nextUrl.searchParams;
  const q = (p.get("q") ?? "").trim();
  const desa = (p.get("desa") ?? "").trim();
  const status = (p.get("status") ?? "").trim();
  const unggulan = (p.get("unggulan") ?? "").trim();
  const sort = p.get("sort") === "tinggi" ? "tinggi" : "";
  const dir = p.get("dir") === "asc" ? "asc" : "desc";

  const filter = new URLSearchParams({ per_page: String(PER_PAGE) });
  if (q) filter.set("q", q);
  if (desa) filter.set("desa", await desaUntukApi(desa));
  if (status) filter.set("status", status);
  // Sama dengan halaman: tab "Dipesan" = status RESERVED_ADMIN.
  if (unggulan === "dipesan") filter.set("status", "RESERVED_ADMIN");
  else if (unggulan) filter.set("unggulan", unggulan);
  if (sort) {
    filter.set("sort", sort);
    filter.set("dir", dir);
  }

  const trees: ApiTree[] = [];
  try {
    for (let page = 1; ; page++) {
      filter.set("page", String(page));
      const res = await apiGet<{ data?: Record<string, unknown>[]; total?: number }>(
        `pohonmapall?${filter.toString()}`,
      );
      const rows = res.data ?? [];
      trees.push(...mapTrees(rows));
      const total = Number(res.total) || 0;
      if (rows.length < PER_PAGE || trees.length >= total || page >= 500) break;
    }
  } catch {
    return NextResponse.json({ error: "Gagal mengambil data pohon dari server." }, { status: 502 });
  }

  const tgl = tanggalFile();
  const bagian = desa ? bagianNamaFile(desa) : "semua";
  const body = buatCsvPohon(trees, await namaMitraMap());

  return new NextResponse(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="data-pohon-${bagian}-${tgl}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
