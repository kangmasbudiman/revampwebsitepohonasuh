"use client";

import { useActionState } from "react";
import { Loader2, Save } from "lucide-react";
import { simpanBatasEmail, type BatasEmailState } from "@/lib/actions/admin-mitra-sertifikat";

// Form kecil pengaturan batas email sertifikat per hari.
// jenis "default" = berlaku untuk semua mitra; "mitra" = batas khusus satu
// mitra (kosongkan agar kembali mengikuti default).
export default function FormBatasEmail({
  jenis,
  id,
  nilai,
  bawaan,
}: {
  jenis: "default" | "mitra";
  id?: number;
  nilai: number | null;
  bawaan?: number;
}) {
  const [state, aksi, pending] = useActionState<BatasEmailState, FormData>(simpanBatasEmail, {});
  const mitra = jenis === "mitra";
  return (
    <form action={aksi} className="space-y-1.5">
      <input type="hidden" name="jenis" value={jenis} />
      {id != null && <input type="hidden" name="id" value={id} />}
      <div className="flex items-center gap-2">
        <input
          type="number"
          name="batas"
          min={mitra ? 0 : 1}
          max={1000}
          step={1}
          required={!mitra}
          defaultValue={nilai ?? ""}
          placeholder={mitra ? `Ikut default (${bawaan})` : undefined}
          aria-label={mitra ? "Batas email khusus mitra per hari" : "Batas default email per hari"}
          className="w-36 rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5 text-sm dark:border-night-700 dark:bg-night-950"
        />
        <span className="text-xs text-zinc-500">email/hari</span>
        <button
          type="submit"
          disabled={pending}
          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
        >
          {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : <Save className="h-3.5 w-3.5" aria-hidden />}
          {pending ? "Menyimpan…" : "Simpan"}
        </button>
      </div>
      {state.pesan && (
        <p role="status" className={`text-[11px] ${state.ok ? "text-emerald-700" : "text-red-600"}`}>
          {state.pesan}
        </p>
      )}
    </form>
  );
}
