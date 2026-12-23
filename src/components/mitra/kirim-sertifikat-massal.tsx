"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  MessageSquareText,
  ShieldAlert,
  Undo2,
  Loader2,
  Paperclip,
  Search,
  Send,
  UserRound,
  X,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { kirimSertifikatMitra } from "@/lib/actions/mitra-sertifikat";
import KartuPratinjau from "@/components/mitra/kartu-pratinjau";

export type PenerimaSertifikat = {
  certnum: string;
  nama: string;
  email: string;
  pohon: string[];
  program: string;
};

export type StatusDesain = "approved" | "pending" | "rejected" | "none" | "unknown";

const INFO_DESAIN: Record<"pending" | "rejected" | "none", { judul: string; isi: string; tombol: string }> = {
  none: {
    judul: "Desain sertifikat belum diajukan",
    isi: "Email sertifikat baru bisa dikirim setelah Anda mengisi Desain Sertifikat (nama organisasi, ucapan, logo) dan desain itu disetujui admin. Pesan dan penerima di bawah tetap bisa disiapkan.",
    tombol: "Isi Desain Sertifikat",
  },
  pending: {
    judul: "Desain sertifikat menunggu persetujuan admin",
    isi: "Email sertifikat bisa dikirim setelah admin menyetujui desain Anda. Sambil menunggu, pesan dan penerima di bawah tetap bisa disiapkan.",
    tombol: "Lihat Desain Sertifikat",
  },
  rejected: {
    judul: "Desain sertifikat ditolak admin",
    isi: "Perbarui lalu simpan ulang desain sertifikat Anda agar ditinjau kembali. Email sertifikat bisa dikirim setelah desain disetujui.",
    tombol: "Perbarui Desain Sertifikat",
  },
};

type Status = "siap" | "mengirim" | "terkirim" | "gagal" | "dilewati";
type Baris = {
  pilih: boolean;
  nama: string;
  email: string;
  /** Alamat CC (opsional), dipisah koma — maks MAKS_CC. */
  cc: string;
  kartu: File | null;
  kartuUrl: string | null;
  lihatKartu: boolean;
  status: Status;
  pesan: string;
  /** null = memakai pesan bersama; string = pesan khusus penerima ini. */
  pesanKhusus: string | null;
};

const MAKS_PESAN = 300;
const KARTU_MAKS = 5 * 1024 * 1024;
const KARTU_TIPE = ["image/jpeg", "image/png", "application/pdf"];
const TOKEN = "{nama}";
const EMAIL_OK = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAKS_CC = 3;

// Pecah isian CC menjadi daftar alamat (koma, titik koma, atau spasi).
function daftarCc(isi: string) {
  return isi.split(/[\s,;]+/).filter(Boolean);
}

const inputCls =
  "w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 disabled:bg-zinc-50 dark:border-night-700 dark:bg-night-950 dark:text-zinc-100";

// Ganti {nama} dengan nama pengadopsi (tanpa membedakan huruf besar/kecil).
export function isiPesan(template: string, nama: string) {
  return template.replace(/\{nama\}/gi, nama.trim() || "Bapak/Ibu");
}

/** Kuota email sertifikat hari ini (diatur admin). null = gagal dimuat. */
export type KuotaEmail = { batas: number; terpakai: number; sisa: number };

export default function KirimSertifikatMassal({
  penerima,
  statusDesain = "unknown",
  kuota = null,
}: {
  penerima: PenerimaSertifikat[];
  statusDesain?: StatusDesain;
  kuota?: KuotaEmail | null;
}) {
  // Terkunci bila desain jelas belum disetujui; "unknown" tidak dikunci
  // (backend tetap menolak bila memang belum disetujui).
  const infoDesain = statusDesain === "approved" || statusDesain === "unknown" ? null : INFO_DESAIN[statusDesain];
  const [baris, setBaris] = useState<Record<string, Baris>>(() =>
    Object.fromEntries(
      penerima.map((p) => [
        p.certnum,
        {
          pilih: false,
          nama: p.nama,
          email: p.email,
          cc: "",
          kartu: null,
          kartuUrl: null,
          lihatKartu: false,
          status: "siap" as Status,
          pesan: "",
          pesanKhusus: null,
        },
      ]),
    ),
  );
  const [template, setTemplate] = useState("");
  const [cari, setCari] = useState("");
  const [program, setProgram] = useState("");
  const [berjalan, setBerjalan] = useState(false);
  const [konfirmasi, setKonfirmasi] = useState(false);
  const [ringkasan, setRingkasan] = useState<string | null>(null);
  // Sisa kuota hari ini — berkurang di layar setiap email terkirim.
  const [sisaKuota, setSisaKuota] = useState<number | null>(kuota ? kuota.sisa : null);
  const pesanRef = useRef<HTMLTextAreaElement>(null);
  // Posisi kursor setelah "Sisipkan nama" — diterapkan setelah React
  // memperbarui isi textarea (kalau langsung, kursor ikut ter-reset).
  const kursorBerikut = useRef<number | null>(null);
  useLayoutEffect(() => {
    const el = pesanRef.current;
    const pos = kursorBerikut.current;
    if (el && pos !== null) {
      kursorBerikut.current = null;
      el.focus();
      el.setSelectionRange(pos, pos);
    }
  }, [template]);

  // URL pratinjau kartu dibuat saat file dipilih; dilepas saat diganti
  // (di handler) dan saat halaman ditinggalkan (di sini).
  const urlAktif = useRef(new Set<string>());
  useEffect(() => {
    const set = urlAktif.current;
    return () => {
      for (const u of set) URL.revokeObjectURL(u);
      set.clear();
    };
  }, []);

  const daftarProgram = useMemo(
    () => [...new Set(penerima.map((p) => p.program).filter(Boolean))].sort(),
    [penerima],
  );
  const tampil = useMemo(() => {
    const q = cari.trim().toLowerCase();
    return penerima.filter((p) => {
      if (program && p.program !== program) return false;
      if (!q) return true;
      const b = baris[p.certnum];
      return [p.certnum, b?.nama ?? p.nama, b?.email ?? p.email, ...p.pohon]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [penerima, cari, program, baris]);

  const dipilih = penerima.filter((p) => baris[p.certnum]?.pilih);
  const belumTerkirim = dipilih.filter((p) => baris[p.certnum].status !== "terkirim");
  const semuaTampilDipilih = tampil.length > 0 && tampil.every((p) => baris[p.certnum]?.pilih);

  const ubah = (certnum: string, data: Partial<Baris>) =>
    setBaris((s) => ({ ...s, [certnum]: { ...s[certnum], ...data } }));

  const pilihSemuaTampil = (nilai: boolean) =>
    setBaris((s) => {
      const n = { ...s };
      for (const p of tampil) n[p.certnum] = { ...n[p.certnum], pilih: nilai };
      return n;
    });

  const pasangKartu = (certnum: string, file: File | null) => {
    const lama = baris[certnum]?.kartuUrl;
    if (lama) {
      URL.revokeObjectURL(lama);
      urlAktif.current.delete(lama);
    }
    if (!file) {
      ubah(certnum, { kartu: null, kartuUrl: null, lihatKartu: false, status: "siap", pesan: "" });
      return;
    }
    if (file.size > KARTU_MAKS) {
      ubah(certnum, { kartu: null, kartuUrl: null, status: "gagal", pesan: "Kartu ucapan maksimal 5 MB." });
      return;
    }
    if (!KARTU_TIPE.includes(file.type)) {
      ubah(certnum, { kartu: null, kartuUrl: null, status: "gagal", pesan: "Kartu harus JPG, PNG, atau PDF." });
      return;
    }
    const url = URL.createObjectURL(file);
    urlAktif.current.add(url);
    ubah(certnum, { kartu: file, kartuUrl: url, lihatKartu: true, status: "siap", pesan: "" });
  };

  const sisipkanNama = () => {
    const el = pesanRef.current;
    const awal = el?.selectionStart ?? template.length;
    const akhir = el?.selectionEnd ?? template.length;
    kursorBerikut.current = awal + TOKEN.length;
    setTemplate(template.slice(0, awal) + TOKEN + template.slice(akhir));
  };

  // Pesan final satu penerima: pesan khusus (bila ditulis) atau pesan
  // bersama — keduanya dengan {nama} diganti nama pengadopsi.
  const pesanUntuk = (certnum: string) => {
    const b = baris[certnum];
    return isiPesan(b.pesanKhusus ?? template, b.nama);
  };

  // Validasi sebelum kirim — dihitung dari pesan final tiap penerima.
  const masalah: string[] = [];
  const pakaiBersama = belumTerkirim.filter((p) => baris[p.certnum].pesanKhusus === null);
  if (pakaiBersama.length > 0 && !template.trim()) {
    masalah.push(
      pakaiBersama.length === belumTerkirim.length
        ? "Tulis pesan terlebih dahulu."
        : `Tulis pesan bersama untuk ${pakaiBersama.length} penerima yang belum punya pesan khusus.`,
    );
  }
  for (const p of belumTerkirim) {
    const b = baris[p.certnum];
    if (!EMAIL_OK.test(b.email.trim())) masalah.push(`${p.certnum}: email tujuan belum valid.`);
    const cc = daftarCc(b.cc);
    if (cc.length > MAKS_CC) masalah.push(`${p.certnum}: CC maksimal ${MAKS_CC} alamat.`);
    else if (cc.some((e) => !EMAIL_OK.test(e))) masalah.push(`${p.certnum}: email CC belum valid.`);
    if (b.pesanKhusus !== null && !b.pesanKhusus.trim()) masalah.push(`${p.certnum}: pesan khusus masih kosong.`);
    if (pesanUntuk(p.certnum).length > MAKS_PESAN) {
      masalah.push(`${p.certnum}: pesan melebihi ${MAKS_PESAN} karakter setelah nama diisi.`);
    }
  }
  if (sisaKuota !== null && sisaKuota <= 0 && belumTerkirim.length > 0) {
    masalah.push(`Kuota email hari ini sudah habis (batas ${kuota?.batas} email per hari). Coba lagi besok.`);
  } else if (sisaKuota !== null && belumTerkirim.length > sisaKuota) {
    masalah.push(`Sisa kuota hari ini ${sisaKuota} email — kurangi pilihan menjadi ${sisaKuota} penerima.`);
  }

  const contoh = dipilih[0];
  const contohPesan = contoh ? pesanUntuk(contoh.certnum) : "";
  const contohKhusus = contoh ? baris[contoh.certnum]?.pesanKhusus !== null : false;
  // Panjang terpanjang pesan bersama setelah nama diisi (penerima yang memakainya).
  const panjangMaks = (pakaiBersama.length ? pakaiBersama : contoh ? [contoh] : []).reduce(
    (m, p) => Math.max(m, isiPesan(template, baris[p.certnum].nama).length),
    0,
  );
  const jumlahKhusus = dipilih.filter((p) => baris[p.certnum].pesanKhusus !== null).length;
  const semuaKhusus = dipilih.length > 0 && jumlahKhusus === dipilih.length;

  const kirimSemua = async () => {
    setKonfirmasi(false);
    setRingkasan(null);
    setBerjalan(true);
    let ok = 0;
    let gagal = 0;
    let berhenti = false;
    for (const p of belumTerkirim) {
      const b = baris[p.certnum];
      if (berhenti) {
        ubah(p.certnum, { status: "dilewati", pesan: "Belum dikirim — batas harian tercapai." });
        continue;
      }
      ubah(p.certnum, { status: "mengirim", pesan: "" });
      const fd = new FormData();
      fd.append("certnum", p.certnum);
      fd.append("to_email", b.email.trim());
      fd.append("to_name", b.nama.trim());
      fd.append("pesan", pesanUntuk(p.certnum));
      const cc = daftarCc(b.cc);
      if (cc.length) fd.append("cc", cc.join(","));
      if (b.kartu) fd.append("kartu", b.kartu);
      try {
        const res = await kirimSertifikatMitra({}, fd);
        if (res.ok) {
          ok++;
          setSisaKuota((n) => (n === null ? n : Math.max(0, n - 1)));
          ubah(p.certnum, { status: "terkirim", pesan: res.pesan ?? "Terkirim." });
        } else {
          gagal++;
          ubah(p.certnum, { status: "gagal", pesan: res.pesan ?? "Gagal dikirim." });
          if (/batas/i.test(res.pesan ?? "")) {
            berhenti = true;
            setSisaKuota((n) => (n === null ? n : 0));
          }
        }
      } catch {
        gagal++;
        ubah(p.certnum, { status: "gagal", pesan: "Tidak dapat menghubungi server." });
      }
    }
    setBerjalan(false);
    setRingkasan(
      `${ok} terkirim${gagal ? `, ${gagal} gagal` : ""}${berhenti ? " — sisanya belum dikirim karena batas harian" : ""}.`,
    );
  };

  if (penerima.length === 0) {
    return (
      <p className="mt-6 max-w-3xl rounded-2xl border border-dashed border-emerald-200 px-6 py-10 text-center text-sm text-zinc-500 dark:border-night-700">
        Belum ada sertifikat yang bisa dikirim.
      </p>
    );
  }

  return (
    <div className="mt-6 space-y-5">
      {infoDesain && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-amber-900 dark:bg-amber-950/40"
        >
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden />
            <div>
              <p className="font-semibold text-amber-900 dark:text-amber-200">{infoDesain.judul}</p>
              <p className="mt-0.5 text-sm text-amber-800 dark:text-amber-300">{infoDesain.isi}</p>
            </div>
          </div>
          <Link
            href="/mitra/desain-sertifikat"
            className="shrink-0 rounded-xl bg-amber-600 px-4 py-2 text-center text-sm font-semibold text-white hover:bg-amber-700"
          >
            {infoDesain.tombol}
          </Link>
        </div>
      )}
      {/* 1. Pesan untuk semua penerima */}
      <section className="rounded-2xl border border-emerald-100 pa-card p-4 shadow-sm sm:p-5 dark:border-night-700">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="pesan-massal" className="flex items-center gap-2 font-semibold text-zinc-800 dark:text-zinc-100">
            <Langkah n={1} /> Pesan untuk semua penerima
          </label>
          <button
            type="button"
            onClick={sisipkanNama}
            disabled={berjalan}
            className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-50 dark:bg-night-800 dark:text-emerald-300"
          >
            <UserRound className="h-3.5 w-3.5" aria-hidden /> Sisipkan nama
          </button>
        </div>
        <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
          Ditulis sekali, dikirim ke semua penerima yang dipilih. Ketik{" "}
          <code className="rounded bg-zinc-100 px-1 dark:bg-night-800">{TOKEN}</code> (atau klik{" "}
          <em>Sisipkan nama</em>) agar tiap email menyebut nama pengadopsinya. Butuh pesan berbeda untuk orang
          tertentu? Klik <em>Tulis pesan khusus</em> di baris orang tersebut.
        </p>
        {semuaKhusus && (
          <p className="mt-2 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800 dark:bg-night-800 dark:text-emerald-200">
            Tidak dipakai — semua penerima terpilih memakai pesan khusus. Boleh dikosongkan.
          </p>
        )}
        <textarea
          id="pesan-massal"
          ref={pesanRef}
          value={template}
          onChange={(e) => setTemplate(e.target.value)}
          disabled={berjalan}
          rows={3}
          placeholder={"Contoh: Halo {nama}, terima kasih telah menjadi bagian dari program kami. Pohon Anda kini tumbuh di hutan desa…"}
          className={`mt-2 ${inputCls} py-2 ${semuaKhusus ? "opacity-60" : ""}`}
        />
        <div className="mt-1 flex flex-wrap justify-between gap-2 text-[11px]">
          <span className="font-medium text-emerald-700 dark:text-emerald-300">
            {jumlahKhusus > 0 && !semuaKhusus
              ? `Dipakai ${dipilih.length - jumlahKhusus} penerima · ${jumlahKhusus} lainnya memakai pesan khusus`
              : ""}
          </span>
          <span className={panjangMaks > MAKS_PESAN ? "text-red-600" : "text-zinc-400"}>
            Terpanjang setelah nama diisi: {panjangMaks}/{MAKS_PESAN}
          </span>
        </div>
      </section>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
      {/* 2. Daftar penerima */}
      <section className="min-w-0 rounded-2xl border border-emerald-100 pa-card p-4 shadow-sm sm:p-5 dark:border-night-700">
        <h2 className="mb-3 flex items-center gap-2 font-semibold text-zinc-800 dark:text-zinc-100">
          <Langkah n={2} /> Pilih penerima
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-0 flex-1 basis-56">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" aria-hidden />
            <input
              value={cari}
              onChange={(e) => setCari(e.target.value)}
              placeholder="Cari nama / email / sertifikat / kode pohon…"
              className="w-full rounded-xl border border-zinc-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-emerald-500 dark:border-night-700 dark:bg-night-950 dark:text-zinc-100"
            />
          </div>
          {daftarProgram.length > 0 && (
            <select
              value={program}
              onChange={(e) => setProgram(e.target.value)}
              className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm dark:border-night-700 dark:bg-night-950 dark:text-zinc-100"
            >
              <option value="">Semua program</option>
              {daftarProgram.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-b border-emerald-50 pb-3 text-sm dark:border-night-800">
          <label className="inline-flex items-center gap-2 font-medium text-zinc-700 dark:text-zinc-200">
            <input
              type="checkbox"
              checked={semuaTampilDipilih}
              onChange={(e) => pilihSemuaTampil(e.target.checked)}
              disabled={berjalan}
              className="h-4 w-4 accent-emerald-600"
            />
            Pilih semua{cari || program ? " yang tampil" : ""} ({tampil.length})
          </label>
          <span className="text-xs text-zinc-500">
            <strong className="text-emerald-700 dark:text-emerald-300">{dipilih.length}</strong> dipilih
            {dipilih.length > 0 && (
              <button
                type="button"
                onClick={() => setBaris((s) => Object.fromEntries(Object.entries(s).map(([k, v]) => [k, { ...v, pilih: false }])))}
                disabled={berjalan}
                className="ml-2 text-emerald-700 underline disabled:opacity-50 dark:text-emerald-300"
              >
                kosongkan
              </button>
            )}
          </span>
        </div>

        <ul className="divide-y divide-emerald-50 dark:divide-night-800">
          {tampil.map((p) => {
            const b = baris[p.certnum];
            return (
              <li key={p.certnum} className={`py-3 ${b.pilih ? "" : "opacity-80"}`}>
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={b.pilih}
                    onChange={(e) => ubah(p.certnum, { pilih: e.target.checked })}
                    disabled={berjalan}
                    aria-label={`Pilih ${p.certnum}`}
                    className="mt-1.5 h-4 w-4 shrink-0 accent-emerald-600"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="font-mono text-xs font-semibold text-zinc-800 dark:text-zinc-100">{p.certnum}</span>
                      <span className="text-xs text-zinc-500">
                        {p.pohon.join(", ")}
                        {p.program && ` · ${p.program}`}
                      </span>
                      <StatusLabel status={b.status} />
                    </div>
                    <div className="mt-2 grid gap-2 sm:grid-cols-2">
                      <label className="block text-[11px] font-medium text-zinc-500">
                        Nama pengadopsi
                        <input
                          value={b.nama}
                          onChange={(e) => ubah(p.certnum, { nama: e.target.value })}
                          disabled={berjalan}
                          className={`mt-0.5 ${inputCls}`}
                        />
                      </label>
                      <label className="block text-[11px] font-medium text-zinc-500">
                        Email tujuan
                        <input
                          type="email"
                          value={b.email}
                          onChange={(e) => ubah(p.certnum, { email: e.target.value })}
                          disabled={berjalan}
                          placeholder="email@contoh.com"
                          className={`mt-0.5 ${inputCls} ${b.pilih && b.email && !EMAIL_OK.test(b.email.trim()) ? "border-red-300" : ""}`}
                        />
                      </label>
                      <label className="block text-[11px] font-medium text-zinc-500 sm:col-span-2">
                        CC <span className="font-normal text-zinc-400">(opsional, maks {MAKS_CC} — pisahkan dengan koma)</span>
                        <input
                          value={b.cc}
                          onChange={(e) => ubah(p.certnum, { cc: e.target.value })}
                          disabled={berjalan}
                          placeholder="mis. keluarga@contoh.com, kantor@contoh.com"
                          className={`mt-0.5 ${inputCls} ${
                            b.pilih &&
                            (daftarCc(b.cc).length > MAKS_CC || daftarCc(b.cc).some((e) => !EMAIL_OK.test(e)))
                              ? "border-red-300"
                              : ""
                          }`}
                        />
                      </label>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                      <label
                        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-emerald-200 px-2.5 py-1 font-semibold text-emerald-700 hover:bg-emerald-50 dark:border-night-700 dark:text-emerald-300 ${berjalan ? "pointer-events-none opacity-50" : ""}`}
                      >
                        <Paperclip className="h-3.5 w-3.5" aria-hidden />
                        {b.kartu ? "Ganti kartu" : "Lampirkan kartu ucapan"}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,application/pdf"
                          className="sr-only"
                          onChange={(e) => {
                            pasangKartu(p.certnum, e.target.files?.[0] ?? null);
                            e.target.value = "";
                          }}
                        />
                      </label>
                      {b.kartu && (
                        <>
                          <span className="max-w-[14rem] truncate text-zinc-600 dark:text-zinc-300">{b.kartu.name}</span>
                          <button
                            type="button"
                            onClick={() => ubah(p.certnum, { lihatKartu: !b.lihatKartu })}
                            className="inline-flex items-center gap-1 text-emerald-700 underline dark:text-emerald-300"
                          >
                            {b.lihatKartu ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                            {b.lihatKartu ? "Sembunyikan" : "Lihat"}
                          </button>
                          <button
                            type="button"
                            onClick={() => pasangKartu(p.certnum, null)}
                            disabled={berjalan}
                            aria-label={`Hapus kartu ${p.certnum}`}
                            className="text-zinc-400 hover:text-red-600"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </>
                      )}
                      {b.pesan && (
                        <span className={b.status === "terkirim" ? "text-emerald-700" : "text-red-600"}>{b.pesan}</span>
                      )}
                    </div>
                    {b.kartu && b.kartuUrl && b.lihatKartu && <KartuPratinjau file={b.kartu} url={b.kartuUrl} />}
                    {b.pesanKhusus === null ? (
                      <button
                        type="button"
                        onClick={() =>
                          // Mulai dari pesan bersama yang sudah berisi nama — tinggal disesuaikan.
                          ubah(p.certnum, { pesanKhusus: template.trim() ? isiPesan(template, b.nama) : "" })
                        }
                        disabled={berjalan}
                        className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 px-2.5 py-1 text-xs font-semibold text-zinc-600 hover:bg-zinc-50 disabled:opacity-50 dark:border-night-700 dark:text-zinc-300 dark:hover:bg-night-800"
                      >
                        <MessageSquareText className="h-3.5 w-3.5" aria-hidden /> Tulis pesan khusus untuk {b.nama.trim() || "penerima ini"}
                      </button>
                    ) : (
                      <div className="mt-2 rounded-xl border border-emerald-100 bg-emerald-50/40 p-2.5 dark:border-night-700 dark:bg-night-900/40">
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-800 dark:text-emerald-200">
                            <MessageSquareText className="h-3.5 w-3.5" aria-hidden /> Pesan khusus
                          </span>
                          <button
                            type="button"
                            onClick={() => ubah(p.certnum, { pesanKhusus: null })}
                            disabled={berjalan}
                            className="inline-flex items-center gap-1 text-[11px] text-emerald-700 underline disabled:opacity-50 dark:text-emerald-300"
                          >
                            <Undo2 className="h-3 w-3" aria-hidden /> Pakai pesan bersama
                          </button>
                        </div>
                        <textarea
                          value={b.pesanKhusus}
                          onChange={(e) => ubah(p.certnum, { pesanKhusus: e.target.value })}
                          disabled={berjalan}
                          rows={3}
                          aria-label={`Pesan khusus ${p.certnum}`}
                          placeholder={`Tulis pesan untuk ${b.nama.trim() || "penerima ini"}…`}
                          className={`mt-1 ${inputCls}`}
                        />
                        <p className={`mt-0.5 text-right text-[11px] ${pesanUntuk(p.certnum).length > MAKS_PESAN ? "text-red-600" : "text-zinc-400"}`}>
                          {pesanUntuk(p.certnum).length}/{MAKS_PESAN}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
          {tampil.length === 0 && <li className="py-8 text-center text-sm text-zinc-500">Tidak ada yang cocok.</li>}
        </ul>
      </section>

      {/* 3. Periksa & kirim */}
      <aside className="h-fit space-y-4 rounded-2xl border border-emerald-100 pa-card p-4 shadow-sm sm:p-5 xl:sticky xl:top-20 dark:border-night-700">
        <h2 className="flex items-center gap-2 font-semibold text-zinc-800 dark:text-zinc-100">
          <Langkah n={3} /> Periksa & kirim
        </h2>
        {dipilih.length === 0 && (
          <p className="text-xs text-zinc-500">Centang penerima di daftar untuk melihat pratinjau pesannya.</p>
        )}
        {contoh && contohPesan.trim() && (
          <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 p-3 text-xs dark:border-night-700 dark:bg-night-900/40">
            <p className="font-semibold text-emerald-900 dark:text-emerald-200">
              Pratinjau untuk {baris[contoh.certnum]?.nama || "penerima"}
              {contohKhusus && <span className="ml-1 font-normal text-emerald-700">(pesan khusus)</span>}
            </p>
            <p className="mt-1 text-zinc-500">
              Kepada: {baris[contoh.certnum]?.email || "—"}
              {daftarCc(baris[contoh.certnum]?.cc ?? "").length > 0 &&
                ` · CC: ${daftarCc(baris[contoh.certnum].cc).join(", ")}`}
            </p>
            <p className="mt-1 whitespace-pre-line text-zinc-700 dark:text-zinc-200">{contohPesan}</p>
            <p className="mt-2 text-zinc-500">
              Dikirim dari Pohon Asuh (balasan masuk ke email mitra Anda) bersama ucapan organisasi, tautan
              sertifikat {contoh.certnum}
              {baris[contoh.certnum]?.kartu ? ", dan kartu ucapan terlampir" : ""}.
            </p>
          </div>
        )}

        {dipilih.length > 0 && masalah.length > 0 && !berjalan && (
          <ul className="space-y-1 rounded-xl bg-amber-50 p-3 text-xs text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
            {masalah.slice(0, 5).map((m) => (
              <li key={m}>• {m}</li>
            ))}
            {masalah.length > 5 && <li>• dan {masalah.length - 5} lainnya…</li>}
          </ul>
        )}

        {konfirmasi ? (
          <div className="rounded-xl border border-emerald-200 p-3 text-sm dark:border-night-700">
            <p>
              Kirim sertifikat ke <strong>{belumTerkirim.length}</strong> penerima
              {belumTerkirim.some((p) => baris[p.certnum].kartu) &&
                ` (${belumTerkirim.filter((p) => baris[p.certnum].kartu).length} dengan kartu ucapan)`}
              {belumTerkirim.some((p) => daftarCc(baris[p.certnum].cc).length) &&
                `, ${belumTerkirim.filter((p) => daftarCc(baris[p.certnum].cc).length).length} di antaranya dengan CC`}
              ? Email tidak bisa ditarik setelah terkirim.
            </p>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={kirimSemua}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                Ya, kirim
              </button>
              <button
                type="button"
                onClick={() => setKonfirmasi(false)}
                className="rounded-lg border border-zinc-200 px-4 py-2 text-sm font-semibold text-zinc-600 dark:border-night-700 dark:text-zinc-300"
              >
                Batal
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setKonfirmasi(true)}
            disabled={berjalan || !!infoDesain || belumTerkirim.length === 0 || masalah.length > 0}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
          >
            {berjalan ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Send className="h-4 w-4" aria-hidden />}
            {berjalan
              ? "Mengirim…"
              : infoDesain
                ? "Menunggu desain sertifikat disetujui"
                : belumTerkirim.length > 0
                ? `Kirim ke ${belumTerkirim.length} penerima`
                : "Pilih penerima dulu"}
          </button>
        )}

        {kuota && sisaKuota !== null && (
          <p
            className={`rounded-lg px-3 py-2 text-xs ${sisaKuota > 0 ? "bg-zinc-50 text-zinc-600 dark:bg-night-800 dark:text-zinc-300" : "bg-amber-50 text-amber-900 dark:bg-amber-950/40 dark:text-amber-200"}`}
          >
            Sisa kuota hari ini: <strong>{sisaKuota}</strong> dari {kuota.batas} email
            {sisaKuota <= 0 && " — kuota kembali penuh besok"}.
          </p>
        )}
        {ringkasan && (
          <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800 dark:bg-night-800 dark:text-emerald-200">
            {ringkasan}
          </p>
        )}
        <p className="text-[11px] text-zinc-400">
          Dikirim satu per satu (satu email per penerima, CC ikut di email yang sama). Batas email per hari diatur admin Pohon Asuh. Kartu ucapan
          JPG/PNG/PDF maks 5 MB per penerima, tidak disimpan di server.
        </p>
      </aside>
      </div>
    </div>
  );
}

function StatusLabel({ status }: { status: Status }) {
  if (status === "mengirim")
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700">
        <Loader2 className="h-3 w-3 animate-spin" aria-hidden /> mengirim…
      </span>
    );
  if (status === "terkirim")
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
        <CheckCircle2 className="h-3 w-3" aria-hidden /> terkirim
      </span>
    );
  if (status === "gagal" || status === "dilewati")
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-600">
        <XCircle className="h-3 w-3" aria-hidden /> {status === "gagal" ? "gagal" : "belum dikirim"}
      </span>
    );
  return null;
}

function Langkah({ n }: { n: number }) {
  return (
    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">
      {n}
    </span>
  );
}
