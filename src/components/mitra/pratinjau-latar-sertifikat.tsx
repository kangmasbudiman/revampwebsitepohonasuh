/* eslint-disable @next/next/no-img-element */

// Pratinjau sertifikat mitra: latar + logo + contoh teks di posisi yang sama
// dengan halaman sertifikat asli (persen dari lembar 828:585.6), supaya mitra
// bisa memastikan desainnya menyisakan ruang untuk teks.
export default function PratinjauLatarSertifikat({
  latarUrl,
  logoUrl,
  nama,
  ucapan,
  tampilArea,
}: {
  latarUrl: string;
  logoUrl: string | null;
  nama: string;
  ucapan: string;
  tampilArea: boolean;
}) {
  return (
    <div className="relative aspect-[828/585.6] w-full overflow-hidden rounded-lg bg-[#f5f5e3] shadow-md [container-type:inline-size]">
      <img src={latarUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />

      {logoUrl && (
        <img
          src={logoUrl}
          alt="Logo"
          className="absolute left-[3%] top-[3%] max-h-[9%] max-w-[22%] object-contain"
        />
      )}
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
      {(ucapan || nama) && (
        <p className="absolute bottom-[3%] left-[23.91%] w-[68%] text-[1.2cqw] italic leading-[1.25] text-[#3f3e3e]">
          {ucapan || `Dari ${nama}`}
        </p>
      )}

      {tampilArea && (
        <>
          <div className="absolute left-[3%] top-[3%] h-[9%] w-[22%] border-2 border-dashed border-sky-500 bg-sky-400/15">
            <span className="absolute left-1 top-0.5 text-[1.1cqw] font-semibold text-sky-700">Logo</span>
          </div>
          <div className="absolute right-[1.5%] top-[1.2%] h-[5%] w-[24%] border-2 border-dashed border-sky-500 bg-sky-400/15">
            <span className="absolute left-1 top-0.5 text-[1.1cqw] font-semibold text-sky-700">Nomor</span>
          </div>
          <div className="absolute left-[23%] top-[25.5%] h-[72%] w-[74.5%] border-2 border-dashed border-rose-500 bg-rose-400/15">
            <span className="absolute right-1 top-0.5 text-[1.2cqw] font-semibold text-rose-700">
              Area teks — biarkan polos / terang
            </span>
          </div>
        </>
      )}
    </div>
  );
}
