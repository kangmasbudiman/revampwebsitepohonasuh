"use client";

import { useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { unduhOrderPdf } from "@/components/order-pdf-button";
import { dataPdfInvoiceAdmin } from "@/lib/actions/invoice-pdf";

// Tombol unduh invoice/receipt di Daftar Invoice admin. Data diambil saat
// diklik (bukan saat render daftar) lalu PDF dibuat dengan generator yang
// sama dengan dashboard donor, jadi isi & formatnya identik.
export default function InvoicePdfButton({
  invoice,
  lunas,
  besar,
}: {
  invoice: string;
  lunas: boolean;
  besar?: boolean;
}) {
  const [memuat, setMemuat] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);

  const unduh = async () => {
    setMemuat(true);
    setGalat(null);
    try {
      const res = await dataPdfInvoiceAdmin(invoice);
      if (!res.ok) {
        setGalat(res.pesan);
        return;
      }
      await unduhOrderPdf(res.args);
    } catch {
      setGalat("Gagal membuat PDF.");
    } finally {
      setMemuat(false);
    }
  };

  const warna = lunas
    ? "border-emerald-200 text-emerald-700 hover:bg-emerald-50 dark:border-night-700 dark:text-emerald-300 dark:hover:bg-night-800"
    : "border-amber-200 text-amber-700 hover:bg-amber-50 dark:border-night-700 dark:text-amber-300 dark:hover:bg-night-800";
  const ukuran = besar ? "gap-2 rounded-xl px-4 py-2 text-sm" : "gap-1.5 rounded-lg px-3 py-1.5 text-xs";
  const Ikon = memuat ? Loader2 : Download;

  return (
    <span className="inline-flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={unduh}
        disabled={memuat}
        title={lunas ? "Unduh tanda terima pembayaran (PDF)" : "Unduh invoice tagihan (PDF)"}
        className={`inline-flex items-center border font-semibold transition-colors disabled:opacity-60 ${ukuran} ${warna}`}
      >
        <Ikon className={`${besar ? "h-4 w-4" : "h-3.5 w-3.5"} ${memuat ? "animate-spin" : ""}`} aria-hidden />
        {lunas ? "Unduh Receipt" : "Unduh Invoice"}
      </button>
      {galat && <span className="text-[11px] text-red-600">{galat}</span>}
    </span>
  );
}
