import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { TAB_STATUS, URUT_STATUS_POHON, ambilStatusPohon, saringPohon, urutkanPohon } from "@/lib/status-pohon";
import { bagianNamaFile, buatCsvPohon, namaMitraMap, tanggalFile } from "@/lib/pohon-csv";

// Ekspor CSV halaman Status Pohon — filter sama persis dengan tabel
// (status, provinsi, lokasi, tahun/bulan, pemilik, harga, pencarian, urutan).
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
  const bulan = tahun && /^(0[1-9]|1[0-2])$/.test(p.get("bulan") ?? "") ? (p.get("bulan") as string) : "";
  const pemilik = ["mitra", "individu"].includes(p.get("pemilik") ?? "") ? (p.get("pemilik") as string) : "";
  const harga = /^\d+$/.test(p.get("harga") ?? "") ? (p.get("harga") as string) : "";
  const urut = URUT_STATUS_POHON[p.get("urut") ?? ""] ? (p.get("urut") as string) : "terbaru";

  let pohon;
  try {
    pohon = (await ambilStatusPohon()).pohon;
  } catch {
    return NextResponse.json({ error: "Gagal mengambil data pohon dari server." }, { status: 502 });
  }
  const baris = urutkanPohon(
    saringPohon(pohon, { provinsi, desa, tahun, q, bulan, pemilik, harga }).filter(
      (t) => !status || t.statusKey === TAB_STATUS[status],
    ),
    urut,
  );

  const body = buatCsvPohon(baris, await namaMitraMap(), true);
  const bagian = [status, provinsi, desa, tahun, bulan, pemilik, harga].filter(Boolean).map(bagianNamaFile).join("-") || "semua";
  return new NextResponse(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="status-pohon-${bagian}-${tanggalFile()}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
