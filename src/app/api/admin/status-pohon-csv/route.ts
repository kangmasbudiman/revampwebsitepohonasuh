import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { TAB_STATUS, ambilStatusPohon, saringPohon } from "@/lib/status-pohon";
import { bagianNamaFile, buatCsvPohon, namaMitraMap, tanggalFile } from "@/lib/pohon-csv";

// Ekspor CSV halaman Status Pohon — filter sama persis dengan tabel
// (status, provinsi, lokasi, tahun adopsi/pesan, pencarian).
export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN" || (session.level ?? 1) !== 1) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const p = req.nextUrl.searchParams;
  const status = TAB_STATUS[p.get("status") ?? ""] ? (p.get("status") as string) : "";
  const provinsi = (p.get("provinsi") ?? "").trim();
  const desa = (p.get("desa") ?? "").trim();
  const tahun = /^\d{4}$/.test(p.get("tahun") ?? "") ? (p.get("tahun") as string) : "";
  const q = (p.get("q") ?? "").trim();

  let pohon;
  try {
    pohon = (await ambilStatusPohon()).pohon;
  } catch {
    return NextResponse.json({ error: "Gagal mengambil data pohon dari server." }, { status: 502 });
  }
  const baris = saringPohon(pohon, { provinsi, desa, tahun, q })
    .filter((t) => !status || t.statusKey === TAB_STATUS[status])
    .sort((a, b) => a.code.localeCompare(b.code, "id", { numeric: true }));

  const body = buatCsvPohon(baris, await namaMitraMap(), true);
  const bagian = [status, provinsi, desa, tahun].filter(Boolean).map(bagianNamaFile).join("-") || "semua";
  return new NextResponse(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="status-pohon-${bagian}-${tanggalFile()}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
