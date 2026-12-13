"use client";

import { useEffect, useRef, useState } from "react";
import { Clock } from "lucide-react";

// Logout otomatis setelah 1 jam tanpa aktivitas (mouse, keyboard, sentuh,
// gulir) — tanpa menunggu pengguna klik/pindah halaman. Dua menit
// sebelumnya muncul peringatan. Waktu aktivitas terakhir dibagi antar-tab
// lewat localStorage, jadi tab lain yang masih dipakai ikut menahan sesi.
// Selama aktif, browser "ping" /sesi berkala agar cookie aktivitas di
// server (proxy.ts) ikut diperbarui walau tidak pindah halaman.

const IDLE_MS = 60 * 60 * 1000;
const PERINGATAN_MS = 2 * 60 * 1000;
const PING_MS = 5 * 60 * 1000;
const KUNCI = "pa_last_activity";
const EVENTS = ["mousemove", "mousedown", "keydown", "scroll", "touchstart", "wheel"] as const;

function bacaTerakhir(): number {
  try {
    return Number(localStorage.getItem(KUNCI)) || 0;
  } catch {
    return 0;
  }
}

export default function IdleLogout() {
  const [sisaMs, setSisaMs] = useState<number | null>(null);
  const terakhirRef = useRef(0);
  const pingRef = useRef(0);
  const keluarRef = useRef(false);

  useEffect(() => {
    const catat = (paksa = false) => {
      const now = Date.now();
      // throttle: tulis paling sering tiap 5 detik
      if (!paksa && now - terakhirRef.current < 5000) return;
      terakhirRef.current = now;
      try {
        localStorage.setItem(KUNCI, String(now));
      } catch {
        // mode privat — cukup nilai di memori
      }
      if (now - pingRef.current > PING_MS) {
        pingRef.current = now;
        fetch("/sesi", { cache: "no-store", credentials: "same-origin" }).catch(() => {});
      }
    };

    const keluar = async () => {
      if (keluarRef.current) return;
      keluarRef.current = true;
      try {
        await fetch("/sesi", { method: "POST", credentials: "same-origin" });
      } catch {
        // tetap arahkan ke halaman masuk; proxy juga menolak sesi idle
      }
      // Muat ulang penuh (bukan router.push) agar seluruh state klien bersih.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.href = "/masuk?session=expired";
    };

    const cek = () => {
      const terakhir = Math.max(terakhirRef.current, bacaTerakhir());
      const sisa = IDLE_MS - (Date.now() - terakhir);
      if (sisa <= 0) {
        void keluar();
        return;
      }
      setSisaMs(sisa <= PERINGATAN_MS ? sisa : null);
    };

    // Mulai hitung dari saat halaman dibuka (ini juga aktivitas).
    pingRef.current = Date.now(); // request halaman ini sudah memperbarui cookie
    catat(true);

    const onAktif = () => catat();
    for (const e of EVENTS) window.addEventListener(e, onAktif, { passive: true });
    // Laptop bangun dari sleep / tab kembali dibuka → cek langsung.
    const onTampil = () => document.visibilityState === "visible" && cek();
    document.addEventListener("visibilitychange", onTampil);
    // Tab lain mencatat aktivitas / logout.
    const onStorage = (e: StorageEvent) => e.key === KUNCI && cek();
    window.addEventListener("storage", onStorage);
    const t = window.setInterval(cek, 1000);

    return () => {
      for (const e of EVENTS) window.removeEventListener(e, onAktif);
      document.removeEventListener("visibilitychange", onTampil);
      window.removeEventListener("storage", onStorage);
      window.clearInterval(t);
    };
  }, []);

  if (sisaMs === null) return null;

  const detik = Math.ceil(sisaMs / 1000);
  const mm = Math.floor(detik / 60);
  const ss = String(detik % 60).padStart(2, "0");

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="idle-judul"
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4"
    >
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-2xl dark:bg-night-900">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-600 dark:bg-amber-950/50 dark:text-amber-300">
          <Clock className="h-6 w-6" aria-hidden />
        </span>
        <h2 id="idle-judul" className="mt-3 text-lg font-bold text-zinc-900 dark:text-zinc-50">
          Sesi akan berakhir
        </h2>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">
          Tidak ada aktivitas hampir 1 jam. Anda akan keluar otomatis dalam
        </p>
        <p className="mt-2 font-mono text-3xl font-bold tabular-nums text-amber-600 dark:text-amber-300" data-testid="idle-hitung">
          {mm}:{ss}
        </p>
        <button
          type="button"
          autoFocus
          className="mt-5 w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
          onClick={() => {
            // klik sudah tercatat oleh listener mousedown; pastikan ping.
            pingRef.current = 0;
            terakhirRef.current = 0;
            window.dispatchEvent(new Event("mousedown"));
            setSisaMs(null);
          }}
        >
          Tetap masuk
        </button>
      </div>
    </div>
  );
}
