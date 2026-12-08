"use client";

import { useRouter } from "next/navigation";
import { Search } from "lucide-react";

export default function NotFoundSearch() {
  const router = useRouter();

  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        const q = String(data.get("keyword") ?? "").trim();
        router.push(q ? `/pohon?keyword=${encodeURIComponent(q)}` : "/pohon");
      }}
      className="w-full max-w-[480px]"
    >
      <label htmlFor="cari-404" className="sr-only">Cari di Pohon Asuh</label>
      <div className="flex min-h-12 items-center gap-2 rounded-full border border-emerald-100 bg-white py-1 pl-4 pr-1.5 shadow-[0_4px_16px_rgba(0,79,59,0.06)]">
        <Search className="h-[18px] w-[18px] shrink-0 text-emerald-700" aria-hidden />
        <input
          id="cari-404"
          name="keyword"
          type="search"
          placeholder="Cari pohon, desa, atau artikel…"
          className="min-w-0 flex-1 bg-transparent text-sm text-zinc-900 outline-none placeholder:text-zinc-400"
        />
        <button
          type="submit"
          className="min-h-9 shrink-0 rounded-full bg-emerald-800 px-4 text-[13px] font-semibold text-white transition hover:bg-emerald-900"
        >
          Cari
        </button>
      </div>
    </form>
  );
}
