"use client";

import { ExternalLink, FileText } from "lucide-react";

// Pratinjau kartu ucapan yang akan dilampirkan (sebelum dikirim): gambar
// tampil langsung, PDF di penampil bawaan browser. File tetap lokal di
// browser; URL objek dibuat & dilepas oleh form pemanggil (saat file dipilih).
export default function KartuPratinjau({ file, url }: { file: File; url: string }) {
  const pdf = file.type === "application/pdf";

  return (
    <div className="mt-3 overflow-hidden rounded-xl border border-emerald-100 bg-white dark:border-night-700 dark:bg-night-950">
      <div className="flex items-center justify-between gap-2 border-b border-emerald-50 px-3 py-2 dark:border-night-800">
        <span className="flex min-w-0 items-center gap-1.5 font-semibold text-emerald-900 dark:text-emerald-200">
          <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden />
          <span className="truncate">Kartu ucapan terlampir — {file.name}</span>
        </span>
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex shrink-0 items-center gap-1 text-emerald-700 underline dark:text-emerald-300"
        >
          Buka penuh <ExternalLink className="h-3 w-3" aria-hidden />
        </a>
      </div>
      {pdf ? (
        <iframe src={url} title={`Pratinjau ${file.name}`} className="h-96 w-full bg-zinc-50" />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element -- blob lokal, bukan aset yang dioptimasi
        <img
          src={url}
          alt={`Pratinjau kartu ucapan ${file.name}`}
          className="mx-auto max-h-96 w-auto object-contain p-2"
        />
      )}
    </div>
  );
}
