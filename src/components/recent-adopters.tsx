"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Gift, Sprout } from "lucide-react";
import { useI18n } from "@/components/i18n-provider";
import type { ApiAdopsiTerKini } from "@/lib/api";
import { labelLokasi } from "@/lib/format";

// Slider "Pengadopsi Terkini" di beranda: kartu bergeser otomatis,
// berhenti saat disentuh/arahkan kursor, bisa digeser manual.
export default function RecentAdopters({
  items,
  labelDesa,
}: {
  items: ApiAdopsiTerKini[];
  labelDesa?: Record<string, string | null>;
}) {
  const { locale, dict } = useI18n();
  const t = dict.home;
  const trackRef = useRef<HTMLDivElement>(null);
  const pausedUntil = useRef(0);
  const [hover, setHover] = useState(false);

  const norm = (v: string) => v.toLowerCase().replace(/[^a-z0-9]/g, "");
  const labelDesaNorm = useMemo(
    () =>
      Object.fromEntries(
        Object.entries(labelDesa ?? {}).map(([k, v]) => [norm(k), v]),
      ),
    [labelDesa],
  );

  const jeda = () => {
    pausedUntil.current = Date.now() + 10_000;
  };

  const geser = (arah: 1 | -1) => {
    const track = trackRef.current;
    if (!track) return;
    const target = track.scrollLeft + arah * track.clientWidth * 0.9;
    track.scrollTo({ left: arah > 0 ? Math.min(target, track.scrollWidth) : Math.max(target, 0), behavior: "smooth" });
  };

  useEffect(() => {
    const id = setInterval(() => {
      const track = trackRef.current;
      if (!track || hover || Date.now() < pausedUntil.current) return;
      const ujung = track.scrollWidth - track.clientWidth - 4;
      if (track.scrollLeft >= ujung) {
        track.scrollTo({ left: 0, behavior: "smooth" });
      } else {
        track.scrollBy({ left: track.clientWidth * 0.9, behavior: "smooth" });
      }
    }, 4000);
    return () => clearInterval(id);
  }, [hover]);

  const fmtTanggal = (tgl: string | null) => {
    if (!tgl) return "";
    const d = new Date(`${tgl}T00:00:00`);
    if (Number.isNaN(d.getTime())) return tgl;
    return new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(d);
  };

  return (
    <section
      className="border-b border-emerald-100 bg-emerald-50/70 py-6"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onTouchStart={jeda}
    >
      <div className="mx-auto max-w-6xl px-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600">
              <Sprout className="h-5 w-5" />
            </span>
            <h2 className="text-base font-bold uppercase tracking-wide text-emerald-800">{t.recentTitle}</h2>
            <span
              data-testid="jml-pengadopsi"
              className="rounded-full bg-emerald-600/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-700"
            >
              {items.length}
            </span>
          </div>
          <div className="flex gap-1.5">
            <button
              type="button"
              aria-label={t.prevSlideAria}
              onClick={() => {
                jeda();
                geser(-1);
              }}
              className="rounded-full border border-emerald-200 bg-white p-2 text-emerald-700 transition-colors hover:bg-emerald-100"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label={t.nextSlideAria}
              onClick={() => {
                jeda();
                geser(1);
              }}
              className="rounded-full border border-emerald-200 bg-white p-2 text-emerald-700 transition-colors hover:bg-emerald-100"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      <div
        ref={trackRef}
        className="mt-4 flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {items.map((it, i) => {
          const hadiah = !!it.penerima;
          return (
            <Link
              key={`${it.code}-${i}`}
              href={`/pohon/${it.code}`}
              data-hadiah={hadiah ? "1" : undefined}
              className={`relative flex min-w-[270px] max-w-[320px] flex-1 snap-start items-center gap-3 rounded-2xl border p-3 shadow-sm transition-all hover:shadow-md ${
                hadiah
                  ? "border-amber-200 bg-gradient-to-br from-amber-50 to-white hover:border-amber-300"
                  : "border-emerald-100 bg-white hover:border-emerald-300"
              }`}
            >
              {it.photoUrl && (
                <span className="relative shrink-0">
                  <Image
                    src={it.photoUrl}
                    alt={it.localName ?? it.code}
                    width={56}
                    height={56}
                    className="h-14 w-14 rounded-xl object-cover"
                  />
                  {hadiah && (
                    <span className="absolute top-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-amber-500 text-white shadow ring-2 ring-white">
                      <Gift className="h-3 w-3" aria-hidden />
                    </span>
                  )}
                </span>
              )}
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-sm font-semibold text-emerald-950">
                  <span className="truncate">{it.penerima || it.adopter}</span>
                  {hadiah && (
                    <span className="shrink-0 rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-700">
                      {t.recentGift}
                    </span>
                  )}
                </p>
                <p className="truncate text-xs text-zinc-600">
                  {hadiah ? (
                    <>
                      <span className="text-amber-700">{t.recentGiftFrom.replaceAll("{name}", it.adopter)}</span>
                      {" · "}
                      {it.localName || it.code}{" "}
                    </>
                  ) : (
                    <>{t.recentAdopts.replaceAll("{tree}", it.localName || it.code)} </>
                  )}
                  <span className="font-mono font-semibold text-emerald-700">{it.code}</span>
                </p>
                <p className="mt-0.5 truncate text-xs text-zinc-400">
                  <span>{labelLokasi({ name: it.desa, label: labelDesaNorm[norm(it.desa)] ?? null })}</span>
                  {it.tanggal ? ` · ${fmtTanggal(it.tanggal)}` : ""}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
