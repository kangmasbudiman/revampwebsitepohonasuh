"use client";

// Tombol + popup pembayaran online (Mayar). Halaman tagihan Mayar dimuat di
// dalam iframe sehingga pembeli tetap di halaman Pohon Asuh. Selama popup
// terbuka, status order diperiksa berkala (router.refresh) — begitu webhook
// Mayar menandai lunas, halaman berganti ke status terbayar dengan sendirinya.

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import { CreditCard, ExternalLink, Loader2, ShieldCheck, X } from "lucide-react";

export type TeksPopupPembayaran = {
  tombol: string;
  judul: string;
  bukaTabBaru: string;
  tutup: string;
  cekOtomatis: string;
  memuat: string;
};

const TEKS_BAWAAN: TeksPopupPembayaran = {
  tombol: "Lanjutkan Pembayaran",
  judul: "Pembayaran Online",
  bukaTabBaru: "Buka di tab baru",
  tutup: "Tutup",
  cekOtomatis: "Status pembayaran diperiksa otomatis. Setelah berhasil membayar, Anda boleh menutup jendela ini.",
  memuat: "Memuat halaman pembayaran…",
};

const JEDA_CEK_MS = 7000;

export default function PopupPembayaran({
  link,
  teks,
  awalTerbuka = false,
  className,
}: {
  link: string;
  teks?: Partial<TeksPopupPembayaran>;
  /** Langsung terbuka saat dipasang (mis. tepat setelah tagihan dibuat). */
  awalTerbuka?: boolean;
  className?: string;
}) {
  const t = { ...TEKS_BAWAAN, ...teks };
  const router = useRouter();
  const [buka, setBuka] = useState(awalTerbuka);
  const [termuat, setTermuat] = useState(false);

  useEffect(() => {
    if (!buka) return;
    const tutupEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setBuka(false);
    };
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", tutupEsc);
    const cek = window.setInterval(() => router.refresh(), JEDA_CEK_MS);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", tutupEsc);
      window.clearInterval(cek);
      // Periksa status sekali lagi saat popup ditutup.
      router.refresh();
    };
  }, [buka, router]);

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setTermuat(false);
          setBuka(true);
        }}
        className={
          className ??
          "inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-emerald-700"
        }
      >
        <CreditCard className="h-4 w-4" aria-hidden /> {t.tombol}
      </button>

      {buka &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t.judul}
            className="fixed inset-0 z-[100] flex items-end justify-center bg-black/60 sm:items-center sm:p-6"
            onClick={(e) => {
              if (e.target === e.currentTarget) setBuka(false);
            }}
          >
            <div className="flex h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:h-[min(88dvh,820px)] sm:rounded-2xl dark:bg-night-900">
              <div className="flex items-center justify-between gap-3 border-b border-zinc-100 px-4 py-3 dark:border-night-700">
                <p className="flex items-center gap-2 text-sm font-bold text-emerald-950 dark:text-white">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" aria-hidden /> {t.judul}
                </p>
                <div className="flex items-center gap-1">
                  <a
                    href={link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 dark:text-emerald-300 dark:hover:bg-night-800"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden /> {t.bukaTabBaru}
                  </a>
                  <button
                    type="button"
                    onClick={() => setBuka(false)}
                    aria-label={t.tutup}
                    className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-night-800"
                  >
                    <X className="h-5 w-5" aria-hidden />
                  </button>
                </div>
              </div>
              <div className="relative flex-1 bg-zinc-50 dark:bg-night-950">
                <iframe
                  src={link}
                  title={t.judul}
                  onLoad={() => setTermuat(true)}
                  allow="payment; clipboard-write"
                  className="h-full w-full border-0 bg-white"
                />
                {!termuat && (
                  <p className="pointer-events-none absolute inset-0 flex items-center justify-center gap-2 bg-zinc-50 text-sm text-zinc-500 dark:bg-night-950">
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> {t.memuat}
                  </p>
                )}
              </div>
              <p className="border-t border-zinc-100 px-4 py-2 text-[11px] leading-4 text-zinc-500 dark:border-night-700">
                {t.cekOtomatis}
              </p>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
