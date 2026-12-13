import { NextResponse } from "next/server";

// Dipakai penjaga idle di browser (components/idle-logout.tsx).
// - GET  : "ping" saat pengguna aktif tanpa pindah halaman — proxy.ts
//          memperbarui cookie aktivitas pada request ini.
// - POST : logout otomatis setelah 1 jam tanpa aktivitas.
// Sengaja di luar /api agar dilewati proxy.

export function GET() {
  return new NextResponse(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}

export function POST() {
  const res = new NextResponse(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  res.cookies.delete("pa_session");
  res.cookies.delete("pa_activity");
  return res;
}
