import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import PrintButton from "@/components/print-button";
import { rupiah } from "@/lib/format";

export const ALAMAT_KANTOR = "Jl. Inu Kertapati No.12, Pematang Sulur, Kec. Telanaipura, Kota Jambi, Jambi 36124";

export type Rekening = { bank: string; noRek: string; atasNama: string };
export type BarisInvoice = { kode: string; pengadopsi: string; total: number };

// Dokumen invoice mitra — tampil di layar dan dirancang untuk dicetak A4.
// Catatan cetak:
// - Kop & penutup sengaja TIDAK memakai tag <header>/<footer>: globals.css
//   menyembunyikan semua header/footer saat print (untuk navigasi situs),
//   dulu ini membuat kop invoice hilang di hasil cetak.
// - Garis dipakai sebagai pemisah utama (bukan warna latar), karena browser
//   umumnya mencetak tanpa "background graphics".
// - Kepala tabel diulang di tiap halaman; baris, ringkasan total, dan kotak
//   pembayaran tidak terpotong antarhalaman.
export default function InvoiceDokumen(p: {
  invoice: string;
  tanggal: string;
  total: number;
  mitraName: string;
  jumlahPengadopsi: number;
  baris: BarisInvoice[];
  rekening: Rekening[];
  email: string;
}) {
  return (
    <main className="pa-invoice mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href="/mitra/tagihan" className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-800 hover:underline dark:text-emerald-300">
          <ArrowLeft className="h-4 w-4" aria-hidden /> Kembali ke Tagihan Saya
        </Link>
        <PrintButton />
      </div>

      <article className="pa-invoice-kertas mt-4 rounded-2xl border border-emerald-100 bg-white p-6 text-zinc-800 shadow-sm sm:p-10">
        {/* Kop */}
        <div className="flex items-start justify-between gap-6 border-b-2 border-emerald-700 pb-4">
          <div className="flex min-w-0 items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/logo_icon.png" alt="Pohon Asuh" width={56} height={56} className="h-14 w-14 shrink-0 rounded-full object-cover" />
            <div className="min-w-0">
              <p className="text-xl font-extrabold leading-tight text-emerald-900">Pohon Asuh</p>
              <p className="text-[11px] font-semibold text-emerald-700">Yayasan KKI Warsi</p>
              <p className="mt-1 max-w-md text-[10.5px] leading-snug text-zinc-500">{ALAMAT_KANTOR}</p>
              <p className="text-[10.5px] leading-snug text-zinc-500">{p.email}</p>
            </div>
          </div>
          <div className="shrink-0 text-right">
            <p className="text-2xl font-extrabold uppercase tracking-[0.2em] text-emerald-900">Invoice</p>
            <p className="mt-1 whitespace-nowrap font-mono text-sm font-bold text-zinc-700">{p.invoice}</p>
          </div>
        </div>

        {/* Info tagihan */}
        <div className="mt-5 grid grid-cols-2 gap-6 text-sm">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">Ditagihkan kepada</p>
            <p className="mt-1 font-bold text-zinc-900">{p.mitraName}</p>
            <p className="text-xs text-zinc-500">Mitra Pohon Asuh</p>
          </div>
          <dl className="grid grid-cols-[auto_auto] justify-end gap-x-4 gap-y-1 text-xs">
            <dt className="text-zinc-500">Tanggal</dt>
            <dd className="text-right font-semibold text-zinc-900">{p.tanggal}</dd>
            <dt className="text-zinc-500">Jumlah pohon</dt>
            <dd className="text-right font-semibold text-zinc-900">{p.baris.length}</dd>
            <dt className="text-zinc-500">Jumlah pengadopsi</dt>
            <dd className="text-right font-semibold text-zinc-900">{p.jumlahPengadopsi}</dd>
          </dl>
        </div>

        {/* Rincian */}
        {p.baris.length > 0 && (
          <table className="mt-6 w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-y border-zinc-300 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                <th className="w-10 py-2 pr-2 text-center">No</th>
                <th className="w-28 py-2 pr-3">Kode Pohon</th>
                <th className="py-2 pr-3">Pengadopsi</th>
                <th className="w-32 py-2 text-right">Jumlah</th>
              </tr>
            </thead>
            <tbody>
              {p.baris.map((b, i) => (
                <tr key={b.kode} className="pa-invoice-baris border-b border-zinc-200 align-top">
                  <td className="py-1.5 pr-2 text-center text-zinc-400">{i + 1}</td>
                  <td className="py-1.5 pr-3 font-mono font-semibold text-zinc-800">{b.kode}</td>
                  <td className="py-1.5 pr-3 text-zinc-700">{b.pengadopsi}</td>
                  <td className="whitespace-nowrap py-1.5 text-right tabular-nums text-zinc-800">{rupiah(b.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {/* Total + pembayaran: satu blok agar tidak terpisah halaman */}
        <div className="pa-invoice-utuh mt-4">
          <div className="ml-auto w-full max-w-xs">
            <div className="flex items-baseline justify-between border-b-2 border-emerald-700 py-2">
              <span className="text-sm font-bold text-emerald-900">Total Tagihan</span>
              <span className="whitespace-nowrap text-lg font-extrabold tabular-nums text-emerald-900">{rupiah(p.total)}</span>
            </div>
          </div>

          <div className="mt-6 rounded-xl border border-zinc-300 p-4">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">Pembayaran via Transfer Bank</p>
            {p.rekening.length > 0 ? (
              <table className="mt-2 text-xs">
                <tbody>
                  {p.rekening.map((r) => (
                    <tr key={r.noRek}>
                      <td className="pr-4 font-semibold text-zinc-700">{r.bank}</td>
                      <td className="pr-4 font-mono text-sm font-bold tracking-wide text-zinc-900">{r.noRek}</td>
                      <td className="text-zinc-600">a.n. {r.atasNama}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="mt-2 text-xs text-zinc-600">Hubungi admin untuk nomor rekening pembayaran.</p>
            )}
            <p className="mt-2 text-[11px] text-zinc-500">
              Cantumkan nomor invoice <span className="font-mono font-semibold text-zinc-700">{p.invoice}</span> pada
              berita transfer, lalu konfirmasi pembayaran ke admin.
            </p>
          </div>

          <p className="mt-8 border-t border-zinc-200 pt-3 text-center text-[10px] text-zinc-400">
            Invoice ini diterbitkan oleh Pohon Asuh — Yayasan KKI Warsi. Terima kasih atas dukungan Anda dalam penghijauan bumi.
          </p>
        </div>
      </article>

      <style>{`
        @media print {
          @page { size: A4 portrait; margin: 14mm 14mm 16mm; }
          html, body, .pa-page { background: white !important; background-image: none !important; }
          .pa-page > div { padding-bottom: 0 !important; }
          .pa-invoice { max-width: none !important; padding: 0 !important; margin: 0 !important; }
          .pa-invoice-kertas { border: 0 !important; border-radius: 0 !important; box-shadow: none !important; padding: 0 !important; margin: 0 !important; }
          .pa-invoice thead { display: table-header-group; }
          .pa-invoice-baris, .pa-invoice-utuh { break-inside: avoid; page-break-inside: avoid; }
          .pa-invoice, .pa-invoice * { print-color-adjust: exact; -webkit-print-color-adjust: exact; }
        }
      `}</style>
    </main>
  );
}
