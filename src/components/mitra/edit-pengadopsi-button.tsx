"use client";

import { useActionState, useEffect, useState } from "react";
import { Pencil, X } from "lucide-react";
import { editPengadopsiMitra, type EditPengadopsiState } from "@/lib/actions/mitra";

const inputCls =
  "w-full rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-[15px] text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100 dark:border-night-700 dark:bg-night-950 dark:text-zinc-100 dark:focus:ring-emerald-900/40";
const labelCls = "mb-1.5 block text-sm font-semibold text-zinc-700 dark:text-zinc-200";

type Props = {
  ids: number[];
  idpohon: string[];
  nama: string;
  email: string;
  certnum: string;
  /** Pohon sudah masuk antrian tagging → nama di papan tidak ikut berubah. */
  terkunci: boolean;
  className?: string;
};

// Tombol "Edit" + popup ubah nama & email pengadopsi (satu sertifikat).
export default function EditPengadopsiButton({ ids, idpohon, nama, email, certnum, terkunci, className }: Props) {
  const [buka, setBuka] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setBuka(true)}
        className={
          className ??
          "inline-flex items-center gap-1 rounded-lg border border-amber-200 px-2.5 py-1.5 text-xs font-semibold text-amber-700 hover:bg-amber-50 dark:border-amber-500/30 dark:text-amber-300 dark:hover:bg-amber-500/10"
        }
      >
        <Pencil className="h-3.5 w-3.5" aria-hidden /> Edit
      </button>
      {buka && (
        <EditModal
          ids={ids}
          idpohon={idpohon}
          nama={nama}
          email={email}
          certnum={certnum}
          terkunci={terkunci}
          onClose={() => setBuka(false)}
        />
      )}
    </>
  );
}

function EditModal({ ids, idpohon, nama, email, certnum, terkunci, onClose }: Omit<Props, "className"> & { onClose: () => void }) {
  const [state, action, pending] = useActionState<EditPengadopsiState, FormData>(editPengadopsiMitra, {});

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Edit pengadopsi">
      <button type="button" className="absolute inset-0 cursor-default bg-black/55" onClick={onClose} aria-label="Tutup popup" />
      <div className="relative w-full max-w-md rounded-2xl bg-white text-left shadow-2xl dark:bg-night-900">
        <div className="flex items-start justify-between gap-3 border-b border-emerald-100 px-5 py-4 dark:border-night-700">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-emerald-700 dark:text-emerald-400">
              {certnum || "Sertifikat belum terbit"}
            </p>
            <h3 className="mt-1 text-lg font-extrabold text-emerald-950 dark:text-emerald-100">Edit Pengadopsi</h3>
            <p className="mt-0.5 break-all font-mono text-xs text-zinc-500 dark:text-zinc-400">{idpohon.join(", ")}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-lg p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-night-800 dark:hover:text-zinc-200"
            aria-label="Tutup"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>

        {state.ok ? (
          <div className="space-y-3 px-5 py-5 text-sm">
            <p className="rounded-xl bg-emerald-50 px-3 py-2.5 font-medium text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-200">
              {state.pesan}
            </p>
            {state.certnumBaru && (
              <p className="rounded-xl bg-amber-50 px-3 py-2.5 text-amber-800 dark:bg-amber-500/10 dark:text-amber-200">
                Karena penerimanya kini berbeda dari pohon lain di sertifikat lama, sertifikat ini mendapat nomor baru:{" "}
                <span className="font-mono font-semibold">{state.certnumBaru}</span>
              </p>
            )}
            <div className="flex justify-end">
              <button type="button" onClick={onClose} className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700">
                Tutup
              </button>
            </div>
          </div>
        ) : (
          <form action={action} className="space-y-4 px-5 py-5">
            <input type="hidden" name="ids" value={ids.join(",")} />
            <div>
              <label htmlFor="edit-nama" className={labelCls}>Nama Pengadopsi</label>
              <input id="edit-nama" name="nama" defaultValue={nama} required maxLength={255} className={inputCls} />
            </div>
            <div>
              <label htmlFor="edit-email" className={labelCls}>Email Pengadopsi</label>
              <input id="edit-email" name="email" type="email" defaultValue={email} placeholder="nama@contoh.com" className={inputCls} />
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">Dipakai saat mengirim sertifikat via email. Kosongkan bila tidak diubah.</p>
            </div>
            {terkunci && (
              <p className="rounded-xl bg-amber-50 px-3 py-2.5 text-xs text-amber-800 dark:bg-amber-500/10 dark:text-amber-200">
                Pohon ini sudah masuk proses tagging, jadi nama di papan pohon tidak ikut berubah. Perubahan hanya berlaku di sertifikat.
              </p>
            )}
            {state.error && (
              <p className="rounded-xl bg-red-50 px-3 py-2.5 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">{state.error}</p>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-zinc-200 px-4 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-night-700 dark:text-zinc-200 dark:hover:bg-night-800"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={pending}
                className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                {pending ? "Menyimpan…" : "Simpan"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
