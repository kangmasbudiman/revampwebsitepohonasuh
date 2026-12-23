"use client";
/* eslint-disable @next/next/no-img-element */

import { useRef } from "react";
import { Move } from "lucide-react";

/** Posisi logo dalam persen lembar sertifikat (kiri-atas logo + lebar). */
export type PosisiLogo = { x: number; y: number; w: number };

// Area teks sertifikat (persen) — logo di sini berisiko menutupi nama/lokasi.
export const AREA_TEKS = { x: 23, y: 25.5, w: 74.5, h: 72 };

export function logoMenimpaTeks(p: PosisiLogo, tinggiPersen: number) {
  return (
    p.x < AREA_TEKS.x + AREA_TEKS.w &&
    p.x + p.w > AREA_TEKS.x &&
    p.y < AREA_TEKS.y + AREA_TEKS.h &&
    p.y + tinggiPersen > AREA_TEKS.y
  );
}

const batas = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

// Pratinjau sertifikat mitra: latar + logo + contoh teks di posisi yang sama
// dengan halaman sertifikat asli (persen dari lembar 828:585.6), supaya mitra
// bisa memastikan desainnya menyisakan ruang untuk teks. Bila `onLogo`
// diberikan, logo bisa digeser & diubah ukurannya.
export default function PratinjauLatarSertifikat({
  latarUrl,
  logoUrl,
  ucapan,
  tampilArea,
  logoPos = null,
  onLogo,
  onTinggiLogo,
}: {
  latarUrl: string;
  logoUrl: string | null;
  /** Nama organisasi (tidak tampil di lembar; dipertahankan untuk kompatibilitas). */
  nama?: string;
  ucapan: string;
  tampilArea: boolean;
  logoPos?: PosisiLogo | null;
  onLogo?: (p: PosisiLogo) => void;
  /** Tinggi logo (persen tinggi lembar) — untuk cek tumpang tindih. */
  onTinggiLogo?: (persen: number) => void;
}) {
  const lembar = useRef<HTMLDivElement>(null);
  const logoRef = useRef<HTMLImageElement>(null);
  const bisaUbah = !!onLogo && !!logoUrl;

  // Posisi aktual logo saat ini (bawaan diukur dari elemen).
  const posisiSekarang = (): PosisiLogo | null => {
    if (logoPos) return logoPos;
    const box = lembar.current?.getBoundingClientRect();
    const el = logoRef.current?.getBoundingClientRect();
    if (!box || !el) return null;
    return {
      x: ((el.left - box.left) / box.width) * 100,
      y: ((el.top - box.top) / box.height) * 100,
      w: (el.width / box.width) * 100,
    };
  };

  const laporTinggi = () => {
    const box = lembar.current?.getBoundingClientRect();
    const el = logoRef.current?.getBoundingClientRect();
    if (box && el && onTinggiLogo) onTinggiLogo((el.height / box.height) * 100);
  };

  // Satu handler untuk geser & ubah ukuran (mode dari data-mode elemen).
  const mulai = (e: React.PointerEvent<HTMLElement>) => {
    if (!onLogo) return;
    const mode = e.currentTarget.dataset.mode === "ukuran" ? "ukuran" : "geser";
    const awal = posisiSekarang();
    const box = lembar.current?.getBoundingClientRect();
    const el = logoRef.current?.getBoundingClientRect();
    if (!awal || !box || !el) return;
    e.preventDefault();
    e.stopPropagation();
    const rasio = el.height / el.width; // tinggi/lebar logo (px)
    const sx = e.clientX;
    const sy = e.clientY;
    const gerak = (ev: PointerEvent) => {
      const dx = ((ev.clientX - sx) / box.width) * 100;
      const dy = ((ev.clientY - sy) / box.height) * 100;
      if (mode === "geser") {
        const tinggi = (awal.w / 100) * box.width * rasio * (100 / box.height);
        onLogo({
          w: awal.w,
          x: batas(awal.x + dx, 0, 100 - awal.w),
          y: batas(awal.y + dy, 0, 100 - tinggi),
        });
      } else {
        const w = batas(awal.w + dx, 4, Math.min(40, 100 - awal.x));
        onLogo({ x: awal.x, y: awal.y, w });
      }
    };
    const selesai = () => {
      window.removeEventListener("pointermove", gerak);
      window.removeEventListener("pointerup", selesai);
      window.removeEventListener("pointercancel", selesai);
      requestAnimationFrame(laporTinggi);
    };
    window.addEventListener("pointermove", gerak);
    window.addEventListener("pointerup", selesai);
    window.addEventListener("pointercancel", selesai);
  };

  // Gaya logo: posisi tersimpan (persen) atau bawaan pojok kiri atas.
  const gayaLogo = logoPos
    ? { left: `${logoPos.x}%`, top: `${logoPos.y}%`, width: `${logoPos.w}%` }
    : undefined;

  return (
    <div
      ref={lembar}
      className="relative aspect-[828/585.6] w-full touch-none select-none overflow-hidden rounded-lg bg-[#f5f5e3] shadow-md [container-type:inline-size]"
    >
      <img src={latarUrl} alt="" draggable={false} className="absolute inset-0 h-full w-full object-cover" />

      <p className="absolute top-[2.27%] right-[2.66%] text-[1.45cqw] text-[#208745]">No.001/CONTOH/2026</p>
      <p className="absolute top-[27.45%] left-[23.91%] w-[72.2%] text-[1.69cqw] leading-[1.07] text-[#545353]">
        Sertifikat Adopsi Pohon
        <br />
        Kami memberikan apresiasi dan terima kasih kepada:
      </p>
      <p className="absolute top-[38.3%] left-[23.83%] w-[72.5%] text-[5.2cqw] leading-[1.02] font-bold text-[#208745]">
        Nama Pengadopsi
      </p>
      <p className="absolute top-[47.95%] left-[23.75%] w-[72.3%] text-[1.69cqw] leading-[1.14] text-[#545353]">
        telah mengadopsi 3 pohon di Desa Contoh, Kabupaten Contoh, Provinsi Contoh
        <br />
        dari 1 Januari 2026 hingga 31 Desember 2026
      </p>
      <p className="absolute top-[58.5%] left-[23.75%] text-[2.58cqw] font-medium text-[#208745]">Pesan & Impresi:</p>
      <p className="absolute top-[63%] left-[23.99%] w-[63.5%] text-[1.5cqw] leading-[1.22] text-[#3f3e3e]">
        Semoga pohon ini tumbuh dan memberi manfaat bagi hutan dan masyarakat.
      </p>
      <p className="absolute top-[72.89%] left-[23.91%] text-[2.58cqw] font-medium text-[#208745]">Pohon yang Diadopsi</p>
      <p className="absolute top-[78.2%] left-[23.91%] w-[54%] text-[1.12cqw] leading-[1.32] text-[#545353]">
        ABC001 · Meranti
        <br />
        ABC002 · Jelutung
      </p>
      {/* Sama dengan sertifikat asli: baris ucapan hanya tampil bila diisi. */}
      {ucapan.trim() && (
        <p className="absolute bottom-[3%] left-[23.91%] w-[68%] text-[1.2cqw] italic leading-[1.25] text-[#3f3e3e]">
          {ucapan}
        </p>
      )}

      {tampilArea && (
        <>
          {!logoPos && (
            <div className="absolute left-[3%] top-[3%] h-[9%] w-[22%] border-2 border-dashed border-sky-500 bg-sky-400/15">
              <span className="absolute left-1 top-0.5 text-[1.1cqw] font-semibold text-sky-700">Logo</span>
            </div>
          )}
          <div className="absolute right-[1.5%] top-[1.2%] h-[5%] w-[24%] border-2 border-dashed border-sky-500 bg-sky-400/15">
            <span className="absolute left-1 top-0.5 text-[1.1cqw] font-semibold text-sky-700">Nomor</span>
          </div>
          <div
            className="absolute border-2 border-dashed border-rose-500 bg-rose-400/15"
            style={{
              left: `${AREA_TEKS.x}%`,
              top: `${AREA_TEKS.y}%`,
              width: `${AREA_TEKS.w}%`,
              height: `${AREA_TEKS.h}%`,
            }}
          >
            <span className="absolute right-1 top-0.5 text-[1.2cqw] font-semibold text-rose-700">
              Area teks — biarkan polos / terang
            </span>
          </div>
        </>
      )}

      {logoUrl && (
        <div
          className={`absolute ${logoPos ? "" : "left-[3%] top-[3%] max-w-[22%]"} ${
            bisaUbah ? "cursor-move rounded outline-2 outline-dashed outline-emerald-500 hover:outline-emerald-600" : ""
          }`}
          style={gayaLogo}
          data-mode="geser"
          onPointerDown={bisaUbah ? mulai : undefined}
        >
          <img
            ref={logoRef}
            src={logoUrl}
            alt="Logo"
            draggable={false}
            onLoad={laporTinggi}
            // Bawaan: maks 9% tinggi lembar (= 6,365cqw) & 22% lebar, sama dengan sertifikat asli.
            className={logoPos ? "block h-auto w-full" : "block h-auto max-h-[6.365cqw] w-auto max-w-full object-contain"}
          />
          {bisaUbah && (
            <>
              <span className="pointer-events-none absolute -top-[1.9cqw] left-0 inline-flex items-center gap-0.5 whitespace-nowrap rounded bg-emerald-600 px-1 text-[1.1cqw] font-semibold text-white">
                <Move className="h-[1.1cqw] w-[1.1cqw]" aria-hidden /> geser
              </span>
              <span
                data-mode="ukuran"
                onPointerDown={mulai}
                aria-label="Ubah ukuran logo"
                className="absolute -right-[0.8cqw] -bottom-[0.8cqw] h-[1.8cqw] min-h-3 w-[1.8cqw] min-w-3 cursor-se-resize rounded-sm border-2 border-white bg-emerald-600 shadow"
              />
            </>
          )}
        </div>
      )}
    </div>
  );
}
