"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import {
  ArrowUp,
  Copy,
  Crosshair,
  LocateFixed,
  Map as MapIcon,
  MapPin,
  Maximize2,
  Satellite,
  TreeDeciduous,
  X,
} from "lucide-react";
import { arahDerajat, formatJarak, jarakMeter, namaArah } from "@/lib/geo";
import type { Basemap, Fokus, Posisi } from "@/components/admin/peta-jarak-pohon";

// MapLibre butuh window → dimuat hanya saat modal dibuka.
const PetaJarakPohon = dynamic(() => import("@/components/admin/peta-jarak-pohon"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center bg-emerald-950 text-sm text-emerald-200">
      Memuat peta…
    </div>
  ),
});

type StatusGps = "menunggu" | "aktif" | "ditolak" | "tidak-didukung" | "gagal";

const PESAN_GPS: Record<Exclude<StatusGps, "aktif">, string> = {
  menunggu: "Mencari sinyal GPS… pastikan izin lokasi diizinkan.",
  ditolak: "Izin lokasi ditolak. Aktifkan izin lokasi untuk situs ini di pengaturan browser agar jarak bisa dihitung.",
  "tidak-didukung": "Perangkat/browser ini tidak mendukung GPS. Lokasi pohon tetap bisa dilihat di peta.",
  gagal: "GPS belum mendapat posisi. Coba pindah ke area lebih terbuka.",
};

export default function LokasiPohonButton({
  lat,
  lng,
  kode,
  nama,
}: {
  lat: number;
  lng: number;
  kode: string;
  nama: string;
}) {
  const [buka, setBuka] = useState(false);
  const [posisi, setPosisi] = useState<Posisi | null>(null);
  const [gps, setGps] = useState<StatusGps>("menunggu");
  const [basemap, setBasemap] = useState<Basemap>("satelit");
  const [fokus, setFokus] = useState<Fokus>({ ke: "keduanya", n: 0 });
  const [tersalin, setTersalin] = useState(false);

  const bukaPeta = () => {
    setPosisi(null);
    setGps(
      typeof navigator !== "undefined" && "geolocation" in navigator && window.isSecureContext
        ? "menunggu"
        : "tidak-didukung",
    );
    setBuka(true);
  };

  // Pantau GPS selama modal terbuka (berhenti saat ditutup — hemat baterai).
  useEffect(() => {
    if (!buka || !("geolocation" in navigator) || !window.isSecureContext) return;
    const id = navigator.geolocation.watchPosition(
      (p) => {
        setPosisi({ lat: p.coords.latitude, lng: p.coords.longitude, akurasi: p.coords.accuracy });
        setGps("aktif");
      },
      (e) => setGps(e.code === e.PERMISSION_DENIED ? "ditolak" : "gagal"),
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 30000 },
    );
    return () => navigator.geolocation.clearWatch(id);
  }, [buka]);

  // Esc menutup & kunci scroll halaman di belakang modal.
  useEffect(() => {
    if (!buka) return;
    const tutup = (e: KeyboardEvent) => e.key === "Escape" && setBuka(false);
    window.addEventListener("keydown", tutup);
    const lama = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", tutup);
      document.body.style.overflow = lama;
    };
  }, [buka]);

  const pohon = { lat, lng };
  const jarak = posisi ? jarakMeter(posisi, pohon) : null;
  const arah = posisi ? arahDerajat(posisi, pohon) : null;
  // "Sampai" bila pohon berada di dalam radius akurasi GPS (min. 10 m).
  const sampai = posisi && jarak !== null && jarak <= Math.max(10, posisi.akurasi);
  const koordinat = `${lat.toFixed(6)}, ${lng.toFixed(6)}`;

  const salin = async () => {
    try {
      await navigator.clipboard.writeText(koordinat);
      setTersalin(true);
      setTimeout(() => setTersalin(false), 1500);
    } catch {
      // clipboard tidak tersedia — abaikan
    }
  };

  const tombolFokus =
    "inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-white px-3 py-2 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-50 disabled:opacity-40 dark:border-night-700 dark:bg-night-900 dark:text-emerald-300 dark:hover:bg-night-800";

  return (
    <>
      <button
        type="button"
        onClick={bukaPeta}
        data-testid="lihat-lokasi-pohon"
        className="inline-flex items-center gap-1 font-medium text-emerald-700 hover:underline dark:text-emerald-400"
      >
        <MapPin className="h-4 w-4" aria-hidden /> Lihat lokasi pohon di peta
      </button>

      {buka && (
        <div
          className="pa-fade-in fixed inset-0 z-[70] flex items-stretch justify-center bg-black/60 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Lokasi pohon ${kode}`}
          onClick={() => setBuka(false)}
        >
          <div
            className="flex h-full w-full flex-col overflow-hidden bg-white shadow-2xl sm:h-[88vh] sm:max-w-4xl sm:rounded-2xl dark:bg-night-950"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center gap-3 border-b border-emerald-100 px-4 py-3 dark:border-night-700">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                <TreeDeciduous className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-emerald-950 dark:text-emerald-50">
                  {nama} <span className="font-mono text-xs text-emerald-700">{kode}</span>
                </p>
                <button
                  type="button"
                  onClick={salin}
                  title="Salin koordinat"
                  className="inline-flex items-center gap-1 font-mono text-xs text-zinc-500 hover:text-emerald-700 dark:text-zinc-400"
                >
                  {koordinat} <Copy className="h-3 w-3" /> {tersalin && <span className="font-sans text-emerald-600">Tersalin</span>}
                </button>
              </div>
              <button
                type="button"
                onClick={() => setBuka(false)}
                aria-label="Tutup peta"
                className="rounded-xl p-2 text-zinc-500 transition-colors hover:bg-zinc-100 dark:hover:bg-night-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Peta */}
            <div className="relative min-h-0 flex-1">
              <PetaJarakPohon pohon={pohon} posisi={posisi} basemap={basemap} fokus={fokus} />
              <div className="absolute top-3 left-3 flex overflow-hidden rounded-xl border border-white/60 bg-white/95 text-xs font-semibold shadow-md dark:border-night-700 dark:bg-night-900/95">
                {(
                  [
                    { v: "satelit", l: "Satelit", icon: Satellite },
                    { v: "standar", l: "Peta", icon: MapIcon },
                  ] as const
                ).map((b) => (
                  <button
                    key={b.v}
                    type="button"
                    onClick={() => setBasemap(b.v)}
                    aria-pressed={basemap === b.v}
                    className={`inline-flex items-center gap-1 px-3 py-2 ${
                      basemap === b.v
                        ? "bg-emerald-600 text-white"
                        : "text-emerald-800 hover:bg-emerald-50 dark:text-emerald-300 dark:hover:bg-night-800"
                    }`}
                  >
                    <b.icon className="h-3.5 w-3.5" /> {b.l}
                  </button>
                ))}
              </div>
            </div>

            {/* Panel jarak */}
            <div className="border-t border-emerald-100 px-4 py-3 dark:border-night-700" aria-live="polite">
              {posisi && jarak !== null && arah !== null ? (
                <div className="flex items-center gap-4">
                  <span
                    className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${
                      sampai ? "bg-emerald-600 text-white" : "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300"
                    }`}
                  >
                    {sampai ? (
                      <TreeDeciduous className="h-7 w-7" />
                    ) : (
                      <ArrowUp className="h-7 w-7 transition-transform" style={{ transform: `rotate(${arah}deg)` }} />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    {sampai ? (
                      <p className="text-lg font-bold text-emerald-700 dark:text-emerald-300" data-testid="jarak-pohon">
                        Anda sudah di sekitar pohon
                      </p>
                    ) : (
                      <p className="text-2xl font-bold tabular-nums text-emerald-950 dark:text-emerald-50" data-testid="jarak-pohon">
                        {formatJarak(jarak)}
                      </p>
                    )}
                    <p className="text-sm text-zinc-600 dark:text-zinc-300">
                      {sampai
                        ? `Pohon berada dalam radius akurasi GPS (±${Math.round(posisi.akurasi)} m). Cocokkan dengan kode ${kode}.`
                        : `Arah ${namaArah(arah)} (${Math.round(arah)}°) · garis lurus dari posisi Anda`}
                    </p>
                    <p className="text-xs text-zinc-400">Akurasi GPS ±{Math.round(posisi.akurasi)} m · diperbarui otomatis</p>
                  </div>
                </div>
              ) : (
                <p className="flex items-start gap-2 text-sm text-zinc-600 dark:text-zinc-300">
                  <Crosshair className={`mt-0.5 h-4 w-4 shrink-0 ${gps === "menunggu" ? "animate-pulse text-sky-600" : "text-amber-600"}`} />
                  {PESAN_GPS[gps === "aktif" ? "menunggu" : gps]}
                </p>
              )}
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  className={tombolFokus}
                  disabled={!posisi}
                  onClick={() => setFokus((f) => ({ ke: "keduanya", n: f.n + 1 }))}
                >
                  <Maximize2 className="h-3.5 w-3.5" /> Saya &amp; pohon
                </button>
                <button type="button" className={tombolFokus} onClick={() => setFokus((f) => ({ ke: "pohon", n: f.n + 1 }))}>
                  <TreeDeciduous className="h-3.5 w-3.5" /> Ke pohon
                </button>
                <button
                  type="button"
                  className={tombolFokus}
                  disabled={!posisi}
                  onClick={() => setFokus((f) => ({ ke: "saya", n: f.n + 1 }))}
                >
                  <LocateFixed className="h-3.5 w-3.5" /> Posisi saya
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
