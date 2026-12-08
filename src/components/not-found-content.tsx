import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ChevronDown, Sprout, TreePine } from "lucide-react";
import NotFoundSearch from "@/components/not-found-search";

const NAV = [
  { href: "/", label: "Beranda" },
  { href: "/pohon", label: "Data Pohon" },
  { href: "/kalkulator-karbon", label: "Kalkulator Karbon" },
  { href: "/blog", label: "Blog & Artikel" },
  { href: "/tentang", label: "Tentang" },
  { href: "/kerjasama-mitra", label: "Mitra" },
  { href: "/faq", label: "Informasi" },
];

const POPULER = [
  { href: "/spesies", label: "Katalog Spesies" },
  { href: "/lokasi", label: "Lokasi Hutan" },
  { href: "/cerita-dampak", label: "Cerita Dampak" },
  { href: "/faq", label: "FAQ" },
];

function Vine({ sisi }: { sisi: "kiri" | "kanan" }) {
  return (
    <svg
      aria-hidden
      width="170"
      height="250"
      viewBox="0 0 170 250"
      className={`absolute top-0 ${sisi === "kiri" ? "left-[4%]" : "right-[6%] scale-x-[-1]"} hidden opacity-85 sm:block`}
    >
      <path d="M24 0 C34 60,14 110,32 170 S44 220,38 250" fill="none" stroke="#5ee9b5" strokeWidth="2.5" />
      <path d="M28 46 q24 -6 32 9 q-22 9 -32 -9z" fill="#009966" />
      <path d="M22 98 q-22 -4 -28 10 q20 6 28 -10z" fill="#5ee9b5" />
      <path d="M32 148 q24 -6 32 9 q-22 9 -32 -9z" fill="#009966" />
      <path d="M40 204 q-22 -4 -28 10 q20 6 28 -10z" fill="#5ee9b5" />
      <path d="M120 0 C128 40,114 80,126 128" fill="none" stroke="#5ee9b5" strokeWidth="2.5" />
      <path d="M122 38 q22 -6 30 8 q-20 8 -30 -8z" fill="#009966" />
      <path d="M120 86 q-20 -4 -26 10 q18 6 26 -10z" fill="#5ee9b5" />
    </svg>
  );
}

function PohonBawah({ sisi }: { sisi: "kiri" | "kanan" }) {
  return (
    <svg
      aria-hidden
      width="260"
      height="520"
      viewBox="0 0 260 520"
      className={`absolute bottom-24 ${sisi === "kiri" ? "-left-10" : "-right-10 scale-x-[-1]"} opacity-90`}
    >
      <path d="M118 520 L124 300 Q126 250 112 210 L132 210 Q140 260 136 300 L142 520Z" fill="#a4f4cf" />
      <path d="M128 300 Q160 270 196 262" fill="none" stroke="#a4f4cf" strokeWidth="8" strokeLinecap="round" />
      <circle cx="124" cy="150" r="96" fill="#d0fae5" />
      <circle cx="60" cy="210" r="62" fill="#d0fae5" />
      <circle cx="190" cy="200" r="66" fill="#d0fae5" />
      <circle cx="200" cy="262" r="40" fill="#ecfdf5" />
      <circle cx="110" cy="96" r="54" fill="#ecfdf5" />
    </svg>
  );
}

export default function NotFoundContent({ showHeader = false }: { showHeader?: boolean }) {
  return (
    <main className="relative flex min-h-[calc(100dvh-65px)] flex-col overflow-hidden bg-gradient-to-b from-white via-white to-emerald-50">
      <Vine sisi="kiri" />
      <Vine sisi="kanan" />
      <PohonBawah sisi="kiri" />
      <PohonBawah sisi="kanan" />

      <div className="relative z-10 mx-auto flex w-full max-w-3xl flex-1 flex-col items-center px-5 pb-16 pt-16 text-center">
        {showHeader && (
        <>
          <div className="mb-6 flex items-center gap-2 text-emerald-900">
            <Image src="/images/logo_icon.png" alt="Pohon Asuh" width={38} height={38} className="rounded-full" />
            <span className="text-base font-bold tracking-tight sm:text-lg">Pohon Asuh</span>
          </div>

          <nav aria-label="Menu utama" className="mb-10 flex flex-wrap justify-center gap-x-5 gap-y-2 text-xs font-medium text-emerald-800/75 sm:text-sm">
            {NAV.map((n, i) => (
              <Link key={n.href} href={n.href} className="inline-flex items-center gap-1 transition hover:text-emerald-950">
                {n.label}
                {(i === 1 || i === 6) && <ChevronDown className="h-3 w-3" aria-hidden />}
              </Link>
            ))}
          </nav>
        </>
      )}

        <div aria-hidden className="flex items-end justify-center gap-2 font-extrabold leading-[0.8] tracking-[-0.04em] text-emerald-950 text-[clamp(120px,15vw,190px)]">
          <span>4</span>
          <svg width="0.95em" height="0.95em" viewBox="0 0 200 200" className="shrink-0 overflow-visible">
            <defs>
              <linearGradient id="kayu404" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#009966" />
                <stop offset="1" stopColor="#004f3b" />
              </linearGradient>
            </defs>
            <path d="M100 10 C100 -10,98 -26,102 -44" fill="none" stroke="#007a55" strokeWidth="5" strokeLinecap="round" />
            <path d="M101 -30 C120 -50,146 -46,152 -30 C132 -18,112 -18,101 -30z" fill="#5ee9b5" />
            <path d="M100 -14 C82 -34,56 -32,50 -16 C70 -4,90 -4,100 -14z" fill="#009966" />
            <circle cx="100" cy="100" r="92" fill="url(#kayu404)" stroke="#a4f4cf" strokeWidth="6" />
            <ellipse cx="102" cy="98" rx="72" ry="68" fill="none" stroke="#d0fae5" strokeWidth="3" opacity="0.85" />
            <ellipse cx="98" cy="101" rx="54" ry="51" fill="none" stroke="#d0fae5" strokeWidth="3" opacity="0.7" />
            <ellipse cx="103" cy="99" rx="37" ry="34" fill="none" stroke="#d0fae5" strokeWidth="3" opacity="0.55" />
            <ellipse cx="100" cy="100" rx="20" ry="18" fill="none" stroke="#d0fae5" strokeWidth="3" opacity="0.45" />
            <circle cx="101" cy="100" r="6" fill="#5ee9b5" />
            <path d="M100 100 L132 58 L140 64 L150 46" fill="none" stroke="#002c22" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span>4</span>
        </div>

        <span className="-mt-2 mb-4 inline-block rounded-lg bg-emerald-100 px-3.5 py-1.5 font-[cursive] text-[clamp(28px,4vw,40px)] leading-none text-emerald-900 -rotate-2">
          Ups, kamu tersesat di hutan!
        </span>

        <p className="max-w-[520px] text-sm leading-relaxed text-zinc-600 sm:text-base">
          Mungkin tautannya keliru, atau halamannya sudah dipindah. Tenang, jalan pulang selalu ada,
          dan masih banyak pohon yang menunggu untuk kamu asuh.
        </p>

        <div className="mt-6 flex w-full flex-wrap justify-center gap-3">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-emerald-600 px-6 text-sm font-semibold text-white transition hover:bg-emerald-700"
          >
            <TreePine className="h-4 w-4" aria-hidden /> Kembali ke Beranda
          </Link>
          <Link
            href="/pohon"
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-emerald-200 bg-white px-6 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-50"
          >
            Lihat Data Pohon <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>

        <div className="mt-6 flex w-full justify-center">
          <NotFoundSearch />
        </div>

        <div className="mt-6 flex w-full flex-wrap items-center justify-center gap-2">
          <span className="text-xs text-zinc-500">Halaman populer:</span>
          {POPULER.map((p) => (
            <Link
              key={p.href}
              href={p.href}
              className="rounded-full border border-emerald-100 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-800 transition hover:bg-emerald-100"
            >
              {p.label}
            </Link>
          ))}
        </div>

        <div className="mt-auto flex items-center gap-2 pt-16 text-xs text-emerald-700/70">
          <Sprout className="h-4 w-4" aria-hidden /> Setiap pohon punya cerita.
        </div>
      </div>
    </main>
  );
}
