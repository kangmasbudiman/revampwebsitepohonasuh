import Image from "next/image";
import { ArrowUp, Check, Leaf, Lock, MapPin } from "lucide-react";
import type { MobileTree } from "./types";
import AddToCartButton from "@/components/add-to-cart-button";
import { co2TotalKg, formatCo2 } from "@/lib/karbon";
import { labelLokasi, rupiah } from "@/lib/format";

export default function TreeCard({
  tree,
  index,
  labels,
  locale,
}: {
  tree: MobileTree;
  index: number;
  labels: { available: string; frozen: string; perYear: string };
  locale: "id" | "en";
}) {
  const beku = tree.frozen;
  const bisa = tree.status === "AVAILABLE" && !tree.frozen && !tree.reservedAdmin;
  const co2 = co2TotalKg(tree.diameterCm);

  return (
    <article
      className={`overflow-hidden rounded-2xl border border-emerald-100 bg-white shadow-sm ${beku ? "opacity-80" : ""}`}
    >
      <div className="relative aspect-[4/3] w-full bg-emerald-50">
        {tree.photoUrl ? (
          <Image
            src={tree.photoUrl}
            alt={tree.localName}
            fill
            loading="lazy"
            sizes="(max-width: 767px) 50vw, 33vw"
            className="object-cover"
          />
        ) : (
          <span className="flex h-full items-center justify-center text-4xl">🌳</span>
        )}
        <span
          className={`absolute left-2 top-2 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold shadow-sm ${
            beku ? "bg-sky-100 text-sky-700" : "bg-emerald-100 text-emerald-700"
          }`}
        >
          {beku ? <Lock className="h-3 w-3" aria-hidden /> : <Check className="h-3 w-3" aria-hidden />}
          {beku ? labels.frozen : labels.available}
        </span>
        {bisa && (
          <div className="absolute right-2 top-2">
            <AddToCartButton
              variant="icon"
              item={{
                code: tree.code,
                localName: tree.localName,
                desa: tree.desa ?? tree.location?.name ?? "",
                priceIdr: tree.priceIdr,
                photoUrl: tree.photoUrl,
              }}
            />
          </div>
        )}
        {co2 != null && co2 > 0 && (
          <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-bold text-emerald-700 shadow-sm backdrop-blur">
            <Leaf className="h-3 w-3" aria-hidden /> ≈ {formatCo2(co2, locale)}
          </span>
        )}
      </div>

      <div className="p-3">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-bold leading-tight text-emerald-950">{tree.localName}</h3>
          <span className="shrink-0 rounded-md bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-700">
            {tree.code}
          </span>
        </div>
        <p className="mt-0.5 truncate text-[11px] italic text-zinc-500">{tree.species ?? "—"}</p>
        <p className="mt-2 inline-flex items-center gap-1 text-[11px] text-zinc-600">
          <MapPin className="h-3.5 w-3.5 text-red-500" aria-hidden />
          {tree.location ? labelLokasi(tree.location) : tree.desa}
        </p>
        <p className="mt-1 flex items-center gap-2 text-[11px] text-zinc-600">
          <span>⌀ {tree.diameterCm ?? 0} cm</span>
          {tree.heightM ? (
            <>
              <span className="text-zinc-300">|</span>
              <span className="inline-flex items-center gap-0.5">
                <ArrowUp className="h-3 w-3" aria-hidden /> {tree.heightM} m
              </span>
            </>
          ) : null}
        </p>
        <div className="mt-3">
          <p className="text-lg font-bold text-emerald-700">{rupiah(tree.priceIdr)}</p>
          <p className="text-[10px] text-zinc-500">{labels.perYear}</p>
        </div>
      </div>
      <span className="sr-only">{index + 1}</span>
    </article>
  );
}
