import { ShieldOff } from "lucide-react";
import { aturBypassOtp } from "@/lib/actions/otp-bypass";
import ConfirmSubmit from "@/components/admin/confirm-submit";

/** Bypass OTP yang berlaku; sampai = teks waktu kedaluwarsa (null = tanpa batas). */
export type InfoBypass = { sampai: string | null; oleh: string };

// Kontrol bypass OTP login untuk satu akun — dipakai di Kelola User & Mitra Adopsi.
export default function BypassOtpControl({
  idmember,
  nama,
  bypass,
  kembali,
}: {
  idmember: number;
  nama: string;
  bypass?: InfoBypass;
  kembali: "/admin/user" | "/admin/mitra";
}) {
  if (bypass) {
    return (
      <div data-testid={`bypass-aktif-${idmember}`}>
        <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2.5 py-1 text-xs font-semibold text-orange-800 dark:bg-orange-950/60 dark:text-orange-300">
          <ShieldOff className="h-3.5 w-3.5" aria-hidden />
          Bypass OTP aktif
        </span>
        <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
          {bypass.sampai ? `s/d ${bypass.sampai}` : "Tanpa batas waktu"}
        </p>
        {bypass.oleh && <p className="text-[11px] text-zinc-400 dark:text-zinc-500">oleh {bypass.oleh}</p>}
        <form action={aturBypassOtp} className="mt-1.5">
          <input type="hidden" name="idmember" value={idmember} />
          <input type="hidden" name="nama" value={nama} />
          <input type="hidden" name="mode" value="mati" />
          <input type="hidden" name="kembali" value={kembali} />
          <ConfirmSubmit
            message={`Matikan bypass OTP untuk ${nama}? Login berikutnya kembali wajib kode OTP.`}
            className="rounded-lg border border-emerald-200 px-2.5 py-1 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-50 dark:border-night-700 dark:text-emerald-300 dark:hover:bg-night-800"
          >
            Matikan bypass
          </ConfirmSubmit>
        </form>
      </div>
    );
  }

  return (
    <form action={aturBypassOtp} className="flex flex-wrap items-center gap-1.5">
      <span className="mr-1 text-xs text-zinc-500 dark:text-zinc-400">Wajib OTP</span>
      <input type="hidden" name="idmember" value={idmember} />
      <input type="hidden" name="mode" value="aktif" />
      <input type="hidden" name="kembali" value={kembali} />
      <select
        name="durasi"
        defaultValue="1"
        aria-label={`Masa berlaku bypass OTP ${nama}`}
        data-testid={`bypass-durasi-${idmember}`}
        className="rounded-lg border border-zinc-200 bg-white px-2 py-1 text-xs text-zinc-700 outline-none focus:border-emerald-500 dark:border-night-700 dark:bg-night-950 dark:text-zinc-200"
      >
        <option value="1">1 hari</option>
        <option value="7">7 hari</option>
        <option value="30">30 hari</option>
        <option value="0">Tanpa batas</option>
      </select>
      <ConfirmSubmit
        message={`Aktifkan bypass OTP untuk ${nama}? Akun ini bisa login hanya dengan email & kata sandi, tanpa kode OTP, selama masa yang dipilih.`}
        confirmLabel="Ya, Bypass"
        className="rounded-lg border border-orange-200 px-2.5 py-1 text-xs font-semibold text-orange-700 transition-colors hover:bg-orange-50 dark:border-orange-900/60 dark:text-orange-300 dark:hover:bg-orange-950/40"
      >
        Bypass
      </ConfirmSubmit>
    </form>
  );
}
