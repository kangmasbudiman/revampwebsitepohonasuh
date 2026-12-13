import { NextResponse, type NextRequest } from "next/server";
import { SignJWT, jwtVerify } from "jose";

const SESSION_COOKIE = "pa_session";
const ACTIVITY_COOKIE = "pa_activity";
const IDLE_MS = 60 * 60 * 1000;
// Umur cookie aktivitas HARUS lebih panjang dari IDLE_MS (ikut umur sesi
// 7 hari). Dulu 1 jam: setelah 1 jam diam cookie sudah dihapus browser,
// terbaca "belum ada aktivitas" → sesi lolos & tidak pernah logout.
const ACTIVITY_MAX_AGE = 60 * 60 * 24 * 7;
const secret = new TextEncoder().encode(process.env.AUTH_SECRET);

async function bacaAktivitas(token?: string): Promise<number | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret);
    return typeof payload.t === "number" ? payload.t : null;
  } catch {
    return null;
  }
}

export async function proxy(request: NextRequest) {
  const session = request.cookies.get(SESSION_COOKIE)?.value;
  const respons = NextResponse.next();

  if (!session) {
    // Akun yang sudah logout tidak perlu cookie aktivitas.
    if (request.cookies.has(ACTIVITY_COOKIE)) respons.cookies.delete(ACTIVITY_COOKIE);
    return respons;
  }

  // Pastikan session masih valid sebelum memperpanjang aktivitas.
  try {
    await jwtVerify(session, secret);
  } catch {
    respons.cookies.delete(SESSION_COOKIE);
    respons.cookies.delete(ACTIVITY_COOKIE);
    return respons;
  }

  const sekarang = Date.now();
  const terakhir = await bacaAktivitas(request.cookies.get(ACTIVITY_COOKIE)?.value);
  if (terakhir !== null && sekarang - terakhir > IDLE_MS) {
    respons.cookies.delete(SESSION_COOKIE);
    respons.cookies.delete(ACTIVITY_COOKIE);
    const url = request.nextUrl.clone();
    url.pathname = "/masuk";
    url.search = "?session=expired";
    return NextResponse.redirect(url);
  }

  const tanda = await new SignJWT({ t: sekarang })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret);

  respons.cookies.set(ACTIVITY_COOKIE, tanda, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: ACTIVITY_MAX_AGE,
  });
  return respons;
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|webp|svg|gif|ico)$).*)",
  ],
};
