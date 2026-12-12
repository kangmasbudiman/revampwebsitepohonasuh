import { ImageOff } from "lucide-react";

// Thumbnail foto pohon untuk daftar admin (Pembekuan Pohon). Foto dibuka
// penuh di tab baru; pohon tanpa foto diberi penanda jelas.
export default function FotoPohonMini({
  url,
  kode,
  size = "h-12 w-12",
}: {
  url: string | null;
  kode: string;
  size?: string;
}) {
  if (!url) {
    return (
      <span
        title="Belum ada foto"
        className={`${size} flex shrink-0 flex-col items-center justify-center rounded-lg border border-dashed border-amber-300 bg-amber-50 text-amber-600 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-400`}
      >
        <ImageOff className="h-4 w-4" aria-hidden />
        <span className="sr-only">Belum ada foto</span>
      </span>
    );
  }
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      title={`Buka foto ${kode}`}
      className={`${size} relative block shrink-0 overflow-hidden rounded-lg bg-emerald-50 ring-1 ring-emerald-100 dark:bg-night-800 dark:ring-night-700`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt={`Foto pohon ${kode}`} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
    </a>
  );
}
