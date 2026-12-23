"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ImageIcon, X } from "lucide-react";
import { simpanDesainSertifikat, type MitraSertifikatState } from "@/lib/actions/mitra-sertifikat";
import FileInput from "@/components/file-input";
import PratinjauLatarSertifikat from "@/components/mitra/pratinjau-latar-sertifikat";

const inputCls =
  "mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 dark:border-night-700 dark:bg-night-950 dark:text-zinc-100";

const LATAR_MAKS = 3 * 1024 * 1024;
const LATAR_TIPE = ["image/jpeg", "image/png", "image/webp"];

// Baca ukuran piksel gambar di browser untuk cek rasio sebelum diunggah.
function ukuranGambar(url: string) {
  return new Promise<{ w: number; h: number }>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight });
    img.onerror = () => reject(new Error("Gambar tidak bisa dibaca"));
    img.src = url;
  });
}

export default function DesainSertifikatForm({
  nama,
  ucapan,
  logoUrl,
  latarUrl,
  latarBawaan,
}: {
  nama: string;
  ucapan: string;
  logoUrl: string | null;
  latarUrl: string | null;
  /** Latar template utama — dipakai bila mitra tidak punya latar sendiri. */
  latarBawaan: string;
}) {
  const [state, action, pending] = useActionState<MitraSertifikatState, FormData>(
    simpanDesainSertifikat,
    {},
  );
  const router = useRouter();

  const [namaIsi, setNamaIsi] = useState(nama);
  const [ucapanIsi, setUcapanIsi] = useState(ucapan);
  const [hapusLogo, setHapusLogo] = useState(false);
  const [hapusLatar, setHapusLatar] = useState(false);
  const [latarBaru, setLatarBaru] = useState<string | null>(null);
  const [latarError, setLatarError] = useState<string | null>(null);
  const [tampilArea, setTampilArea] = useState(true);
  const latarInput = useRef<HTMLInputElement>(null);

  // URL pratinjau dibuat di handler; dilepas saat diganti dan saat keluar.
  const urlAktif = useRef<string | null>(null);
  useEffect(
    () => () => {
      if (urlAktif.current) URL.revokeObjectURL(urlAktif.current);
    },
    [],
  );
  const gantiUrl = (url: string | null) => {
    if (urlAktif.current) URL.revokeObjectURL(urlAktif.current);
    urlAktif.current = url;
    setLatarBaru(url);
  };

  const batalLatar = () => {
    gantiUrl(null);
    if (latarInput.current) latarInput.current.value = "";
  };

  const pilihLatar = async (file: File | null) => {
    setLatarError(null);
    if (!file) return batalLatar();
    const tolak = (pesan: string) => {
      setLatarError(pesan);
      batalLatar();
    };
    if (!LATAR_TIPE.includes(file.type)) return tolak("Latar harus berupa JPG, PNG, atau WebP.");
    if (file.size > LATAR_MAKS) return tolak("Ukuran latar maksimal 3 MB — kompres dulu gambarnya.");
    const url = URL.createObjectURL(file);
    try {
      const { w, h } = await ukuranGambar(url);
      const rasio = w / h;
      if (w < 1200) {
        URL.revokeObjectURL(url);
        return tolak(`Lebar gambar ${w} px — minimal 1200 px agar tajam saat dicetak.`);
      }
      if (rasio < 1.34 || rasio > 1.49) {
        URL.revokeObjectURL(url);
        return tolak(`Ukuran ${w}×${h} px bukan rasio A4 landscape. Gunakan mis. 3508×2480 atau 1754×1240 px.`);
      }
    } catch {
      URL.revokeObjectURL(url);
      return tolak("Gambar tidak bisa dibaca.");
    }
    setHapusLatar(false);
    gantiUrl(url);
  };

  const latarTampil = latarBaru ?? (!hapusLatar && latarUrl ? latarUrl : latarBawaan);
  const pakaiBawaan = !latarBaru && (hapusLatar || !latarUrl);

  return (
    <form
      action={action}
      onSubmit={() => window.setTimeout(() => router.refresh(), 600)}
      className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]"
    >
      <div className="space-y-5">
        <div>
          <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-200">Nama organisasi</label>
          <input
            name="nama_organisasi"
            required
            value={namaIsi}
            onChange={(e) => setNamaIsi(e.target.value)}
            className={inputCls}
            placeholder="Nama company Anda"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-200">
            Logo organisasi <span className="text-zinc-400">(PNG/JPG/WebP, maks 2MB)</span>
          </label>
          <p className="mt-0.5 text-[11px] text-zinc-500">
            Logo kecil di pojok kiri atas sertifikat — bukan desain sertifikat utuh.
          </p>
          <div className="mt-1">
            <FileInput name="logo" maxBytes={2 * 1024 * 1024} />
          </div>
          {logoUrl && (
            <div className="mt-2 flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={logoUrl}
                alt="Logo saat ini"
                className={`h-14 w-auto max-w-40 rounded border border-zinc-100 object-contain ${hapusLogo ? "opacity-30" : ""}`}
              />
              <label className="inline-flex items-center gap-1.5 text-xs text-zinc-600 dark:text-zinc-300">
                <input
                  type="checkbox"
                  name="hapus_logo"
                  value="1"
                  checked={hapusLogo}
                  onChange={(e) => setHapusLogo(e.target.checked)}
                  className="h-4 w-4 accent-red-600"
                />
                Hapus logo saat ini
              </label>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-emerald-100 bg-emerald-50/40 p-4 dark:border-night-700 dark:bg-night-900/40">
          <label className="flex items-center gap-2 text-sm font-semibold text-zinc-800 dark:text-zinc-100">
            <ImageIcon className="h-4 w-4 text-emerald-600" aria-hidden /> Latar sertifikat{" "}
            <span className="font-normal text-zinc-400">(opsional)</span>
          </label>
          <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
            Desain sertifikat versi organisasi Anda. JPG/PNG/WebP landscape rasio A4 (mis. 3508×2480 atau
            1754×1240 px), maks 3 MB. Biarkan <strong>area teks</strong> (kotak merah di pratinjau) polos/terang
            karena nama, lokasi, dan daftar pohon dicetak di sana. Tanpa latar, sertifikat memakai desain
            standar Pohon Asuh.
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <input
              ref={latarInput}
              type="file"
              name="latar"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => pilihLatar(e.target.files?.[0] ?? null)}
              className="block w-full max-w-sm text-sm text-zinc-600 file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-100 file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-emerald-700 hover:file:bg-emerald-200 dark:text-zinc-300"
            />
            {latarBaru && (
              <button
                type="button"
                onClick={batalLatar}
                className="inline-flex items-center gap-1 text-xs text-zinc-500 hover:text-red-600"
              >
                <X className="h-3.5 w-3.5" /> Batalkan
              </button>
            )}
          </div>
          {latarError && <p className="mt-2 text-xs font-medium text-red-600">{latarError}</p>}
          {latarUrl && !latarBaru && (
            <label className="mt-2 inline-flex items-center gap-1.5 text-xs text-zinc-600 dark:text-zinc-300">
              <input
                type="checkbox"
                name="hapus_latar"
                value="1"
                checked={hapusLatar}
                onChange={(e) => setHapusLatar(e.target.checked)}
                className="h-4 w-4 accent-red-600"
              />
              Hapus latar saat ini (kembali ke desain standar)
            </label>
          )}
          <a
            href={latarBawaan}
            download
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 block text-xs text-emerald-700 underline dark:text-emerald-300"
          >
            Unduh desain standar sebagai acuan tata letak
          </a>
        </div>

        <div>
          <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-200">Ucapan di sertifikat</label>
          <textarea
            name="ucapan"
            rows={3}
            maxLength={200}
            value={ucapanIsi}
            onChange={(e) => setUcapanIsi(e.target.value)}
            className={inputCls}
            placeholder="Ucapan singkat dari organisasi Anda"
          />
          <p className="mt-1 text-[11px] text-zinc-400">Maksimal 200 karakter.</p>
        </div>

        {state.pesan && (
          <p
            className={`rounded-lg px-3 py-2 text-sm ${
              state.ok ? "bg-emerald-50 text-emerald-700 dark:bg-night-800" : "bg-red-50 text-red-600"
            }`}
          >
            {state.pesan}
          </p>
        )}
        <div>
          <button
            type="submit"
            disabled={pending}
            className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
          >
            {pending ? "Menyimpan…" : "Simpan Desain"}
          </button>
          <p className="mt-2 text-[11px] text-zinc-500">
            Setiap perubahan akan ditinjau ulang admin sebelum dipakai di sertifikat.
          </p>
        </div>
      </div>

      <div className="h-fit xl:sticky xl:top-20">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-bold text-emerald-950 dark:text-white">
            Pratinjau sertifikat
            {pakaiBawaan && <span className="ml-1 font-normal text-zinc-500">(desain standar)</span>}
            {latarBaru && <span className="ml-1 font-normal text-amber-600">(belum disimpan)</span>}
          </p>
          <label className="inline-flex items-center gap-1.5 text-xs text-zinc-600 dark:text-zinc-300">
            <input
              type="checkbox"
              checked={tampilArea}
              onChange={(e) => setTampilArea(e.target.checked)}
              className="h-4 w-4 accent-emerald-600"
            />
            Tampilkan area teks
          </label>
        </div>
        <PratinjauLatarSertifikat
          latarUrl={latarTampil}
          logoUrl={hapusLogo ? null : logoUrl}
          nama={namaIsi}
          ucapan={ucapanIsi}
          tampilArea={tampilArea}
        />
        <p className="mt-2 text-[11px] text-zinc-500">
          Teks di atas hanya contoh. Posisi dan ukurannya sama dengan sertifikat asli.
        </p>
      </div>
    </form>
  );
}
