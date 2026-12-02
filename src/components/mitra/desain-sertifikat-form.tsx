"use client";

import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { simpanDesainSertifikat, type MitraSertifikatState } from "@/lib/actions/mitra-sertifikat";
import FileInput from "@/components/file-input";

const inputCls =
  "mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 dark:border-night-700 dark:bg-night-950 dark:text-zinc-100";

export default function DesainSertifikatForm({
  nama,
  ucapan,
  logoUrl,
}: {
  nama: string;
  ucapan: string;
  logoUrl: string | null;
}) {
  const [state, action, pending] = useActionState<MitraSertifikatState, FormData>(
    simpanDesainSertifikat,
    {},
  );
  const router = useRouter();

  return (
    <form
      action={action}
      onSubmit={() => window.setTimeout(() => router.refresh(), 400)}
      className="space-y-4"
    >
      <div>
        <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-200">
          Nama organisasi
        </label>
        <input name="nama_organisasi" required defaultValue={nama} className={inputCls} placeholder="Nama company Anda" />
      </div>
      <div>
        <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-200">
          Logo organisasi <span className="text-zinc-400">(PNG/JPG/WebP, maks 2MB)</span>
        </label>
        <div className="mt-1">
          <FileInput name="logo" />
        </div>
        {logoUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logoUrl} alt="Logo saat ini" className="mt-2 h-16 w-auto max-w-40 object-contain" />
        )}
      </div>
      <div>
        <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-200">
          Ucapan di sertifikat
        </label>
        <textarea
          name="ucapan"
          rows={3}
          maxLength={200}
          defaultValue={ucapan}
          className={inputCls}
          placeholder="Ucapan singkat dari organisasi Anda"
        />
        <p className="mt-1 text-[11px] text-zinc-400">Maksimal 200 karakter.</p>
      </div>
      {state.pesan && (
        <p
          className={`rounded-lg px-3 py-2 text-sm ${
            state.ok
              ? "bg-emerald-50 text-emerald-700 dark:bg-night-800"
              : "bg-red-50 text-red-600"
          }`}
        >
          {state.pesan}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
      >
        {pending ? "Menyimpan…" : "Simpan Desain"}
      </button>
    </form>
  );
}
