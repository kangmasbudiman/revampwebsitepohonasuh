import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

// Bypass OTP 2FA per akun. Disimpan sebagai JSON di folder data/ — di server
// folder ini volume Docker (./data:/app/data), jadi tetap ada setelah deploy
// ulang. Backend Laravel tidak terlibat: keputusan wajib-OTP ada di server
// action login (lib/actions/auth.ts).

export type BypassOtp = {
  userId: number;
  nama: string;
  email: string;
  /** Epoch ms kedaluwarsa; null = tanpa batas sampai dimatikan. */
  sampai: number | null;
  dibuat: number;
  olehId: number;
  olehNama: string;
};

const FILE = path.join(process.cwd(), "data", "otp-bypass.json");

async function bacaSemua(): Promise<BypassOtp[]> {
  try {
    const isi = JSON.parse(await readFile(FILE, "utf8"));
    return Array.isArray(isi) ? (isi as BypassOtp[]) : [];
  } catch {
    return [];
  }
}

async function tulisSemua(data: BypassOtp[]) {
  await mkdir(path.dirname(FILE), { recursive: true });
  const tmp = `${FILE}.${process.pid}.tmp`;
  await writeFile(tmp, JSON.stringify(data, null, 2), "utf8");
  await rename(tmp, FILE);
}

const masihBerlaku = (b: BypassOtp, now = Date.now()) => b.sampai === null || b.sampai > now;

/** Bypass yang masih berlaku (yang kedaluwarsa disaring). */
export async function daftarBypassOtp(): Promise<BypassOtp[]> {
  const now = Date.now();
  return (await bacaSemua()).filter((b) => masihBerlaku(b, now));
}

export async function bypassOtpAktif(userId: number): Promise<BypassOtp | null> {
  return (await daftarBypassOtp()).find((b) => b.userId === userId) ?? null;
}

export async function aktifkanBypassOtp(entri: BypassOtp) {
  const now = Date.now();
  const sisa = (await bacaSemua()).filter((b) => b.userId !== entri.userId && masihBerlaku(b, now));
  await tulisSemua([...sisa, entri]);
}

export async function matikanBypassOtp(userId: number) {
  const now = Date.now();
  await tulisSemua((await bacaSemua()).filter((b) => b.userId !== userId && masihBerlaku(b, now)));
}

/** Waktu kedaluwarsa bypass untuk ditampilkan (WIB). */
export const fmtWaktuBypass = (ms: number) =>
  new Date(ms).toLocaleString("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
