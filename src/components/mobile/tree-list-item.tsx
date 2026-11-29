import Image from "next/image";
import Link from "next/link";
import { ArrowUp, Check, ChevronRight, Leaf, Lock, MapPin } from "lucide-react";
import type { MobileTree } from "./types";
import AddToCartButton from "@/components/add-to-cart-button";
import { co2TotalKg, formatCo2 } from "@/lib/karbon";
import { labelLokasi, rupiah } from "@/lib/format";

export default function TreeListItem({
  tree,
  index,
  labels,
  locale,
}: {
  tree: MobileTree;
  index: number;
  labels: { available: string; frozen: string; adopt: string; detail: string; perYear: string };
  locale: "id" | "en";
}) {
  const beku = tree.frozen;
  const bisa = tree.status === "AVAILABLE" && !tree.frozen && !tree.reservedAdmin;
  const co2 = co2TotalKg(tree.diameterCm);

  return (
    <article className={`rounded-2xl border border-emerald-100 bg-white p-3 shadow-sm ${beku ? "opacity-80" : ""}`}>
      <div className="flex gap-3">
        <div className="relative h-20 w-24 shrink-0 overflow-hidden rounded-xl bg-emerald-50">
          {tree.photoUrl ? (
            <Image src={tree.photoUrl} alt={tree.localName} fill sizes="96px" className="object-cover" />
          ) : (
            <span className="flex h-full items-center justify-center text-2xl">🌳</span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate font-bold text-emerald-950">{tree.localName}</p>
              <p className="font-mono text-[10px] text-zinc-400">{index + 1} · {tree.code}</p>
            </div>
            <span
              className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                beku ? "bg-sky-100 text-sky-700" : "bg-emerald-100 text-emerald-700"
              }`}
            >
              {beku ? <Lock className="h-3 w-3" aria-hidden /> : <Check className="h-3 w-3" aria-hidden />}
              {beku ? labels.frozen : labels.available}
            </span>
          </div>
          <p className="mt-1 inline-flex items-center gap-1 truncate text-[11px] text-zinc-600">
            <MapPin className="h-3.5 w-3.5 text-red-500" aria-hidden />
            {tree.location ? labelLokasi(tree.location) : tree.desa}
            {" · ⌀ "}{tree.diameterCm ?? 0} cm
            {tree.heightM ? <><ArrowUp className="h-3 w-3" aria-hidden /> {tree.heightM} m</> : null}
          </p>
          <p className="mt-1 text-sm font-bold text-emerald-700">{rupiah(tree.priceIdr)}</p>
          {co2 != null && co2 > 0 && (
            <p className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-600">
              <Leaf className="h-3 w-3" aria-hidden /> ≈ {formatCo2(co2, locale)}
            </p>
          )}
        </div>
      </div>
      <div className="mt-3 flex gap-2">
        <Link
          href={`/pohon/${tree.code}`}
          className="inline-flex min-h-11 flex-1 items-center justify-center gap-1 rounded-full border border-emerald-200 px-3 text-xs font-bold text-emerald-700"
        >
          {labels.detail} <ChevronRight className="h-3.5 w-3.5" aria-hidden />
        </Link>
        {bisa ? (
          <AddToCartButton
            variant="solid"
            label={labels.adopt}
            item={{
              code: tree.code,
              localName: tree.localName,
              desa: tree.desa ?? tree.location?.name ?? "",
              priceIdr: tree.priceIdr,
              photoUrl: tree.photoUrl,
            }}
          />
        ) : (
          <button disabled className="min-h-11 flex-1 rounded-full bg-zinc-100 text-xs font-bold text-zinc-400">
            {labels.adopt}
          </button>
        )}
      </div>
    </article>
  );
}
