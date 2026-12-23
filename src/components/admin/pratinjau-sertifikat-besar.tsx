"use client";

import { useEffect, useState } from "react";
import { Maximize2, X } from "lucide-react";
import PratinjauLatarSertifikat, { type PosisiLogo } from "@/components/mitra/pratinjau-latar-sertifikat";

// Pratinjau kecil di kartu persetujuan; klik untuk membuka versi besar
// (modal) supaya admin bisa memeriksa logo, latar, dan tata letak teks.
export default function PratinjauSertifikatBesar({
  judul,
  latarUrl,
  logoUrl,
  logoPos,
  nama,
  ucapan,
}: {
  judul: string;
  latarUrl: string;
  logoUrl: string | null;
  logoPos: PosisiLogo | null;
  nama: string;
  ucapan: string;
}) {
  const [buka, setBuka] = useState(false);
  const [area, setArea] = useState(false);

  useEffect(() => {
    if (!buka) return;
    const tutup = (e: KeyboardEvent) => e.key === "Escape" && setBuka(false);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", tutup);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", tutup);
    };
  }, [buka]);

  const lembar = (tampilArea: boolean) => (
    <PratinjauLatarSertifikat
      latarUrl={latarUrl}
      logoUrl={logoUrl}
      logoPos={logoPos}
      nama={nama}
      ucapan={ucapan}
      tampilArea={tampilArea}
    />
  );

  return (
    <>
      <button
        type="button"
        onClick={() => setBuka(true)}
        aria-label={`Perbesar pratinjau sertifikat ${judul}`}
        className="group relative block w-full cursor-zoom-in rounded-lg text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
      >
        {lembar(false)}
        <span className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-lg bg-black/0 transition-colors group-hover:bg-black/25">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-xs font-semibold text-emerald-800 opacity-0 shadow transition-opacity group-hover:opacity-100">
            <Maximize2 className="h-3.5 w-3.5" aria-hidden /> Lihat besar
          </span>
        </span>
      </button>

      {buka && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Pratinjau sertifikat ${judul}`}
          onClick={() => setBuka(false)}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-3 sm:p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[min(92vw,calc((100vh-9rem)*828/585.6))] rounded-2xl bg-white p-3 shadow-2xl sm:p-4 dark:bg-night-900"
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-bold text-emerald-950 dark:text-white">
                Pratinjau sertifikat — {judul}
              </p>
              <div className="flex items-center gap-3">
                <label className="inline-flex items-center gap-1.5 text-xs text-zinc-600 dark:text-zinc-300">
                  <input
                    type="checkbox"
                    checked={area}
                    onChange={(e) => setArea(e.target.checked)}
                    className="h-4 w-4 accent-emerald-600"
                  />
                  Tampilkan area teks
                </label>
                <button
                  type="button"
                  onClick={() => setBuka(false)}
                  aria-label="Tutup pratinjau"
                  className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-800 dark:hover:bg-night-800"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>
            {lembar(area)}
            <p className="mt-2 text-[11px] text-zinc-500">
              Nama, lokasi, dan pohon hanya contoh — posisi & ukuran sama dengan sertifikat asli. Tekan Esc atau klik
              di luar untuk menutup.
            </p>
          </div>
        </div>
      )}
    </>
  );
}
