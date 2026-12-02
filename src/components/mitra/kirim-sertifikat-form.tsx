"use client";

import { useActionState, useState } from "react";
import { kirimSertifikatMitra, type MitraSertifikatState } from "@/lib/actions/mitra-sertifikat";

const inputCls =
  "mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 dark:border-night-700 dark:bg-night-950 dark:text-zinc-100";

export default function KirimSertifikatForm({
  sertifikat,
}: {
  sertifikat: { certnum: string; nama: string; idpohon: string }[];
}) {
  const [state, action, pending] = useActionState<MitraSertifikatState, FormData>(
    kirimSertifikatMitra,
    {},
  );
  const [certnum, setCertnum] = useState(sertifikat[0]?.certnum ?? "");
  const dipilih = sertifikat.find((s) => s.certnum === certnum);

  return (
    <form action={action} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-200">
          Sertifikat
        </label>
        <select name="certnum" value={certnum} onChange={(e) => setCertnum(e.target.value)} className={inputCls} required>
          {sertifikat.map((s) => (
            <option key={s.certnum} value={s.certnum}>
              {s.certnum} — {s.nama} ({s.idpohon})
            </option>
          ))}
        </select>
        {sertifikat.length === 0 && (
          <p className="mt-2 text-sm text-red-600">Belum ada sertifikat yang bisa dikirim.</p>
        )}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-200">
            Email tujuan
          </label>
          <input name="to_email" type="email" required className={inputCls} placeholder="penerima@example.com" />
        </div>
        <div>
          <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-200">
            Nama penerima
          </label>
          <input name="to_name" className={inputCls} placeholder="Nama penerima" />
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-200">
          Pesan khusus dari Anda
        </label>
        <textarea name="pesan" required rows={4} maxLength={300} className={inputCls} placeholder="Tulis ucapan atau pesan sebelum mengirim…" />
        <p className="mt-1 text-[11px] text-zinc-400">Maksimal 300 karakter.</p>
      </div>

      {dipilih && (
        <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 p-3 text-xs dark:border-night-700 dark:bg-night-900/40">
          <p className="font-semibold text-emerald-900 dark:text-emerald-200">Pratinjau pengiriman</p>
          <p className="mt-1 text-zinc-600 dark:text-zinc-300">
            Sertifikat <strong>{dipilih.certnum}</strong> akan dikirim dari Pohon Asuh dengan reply-to email mitra Anda. Ucapan organisasi dan pesan khusus ditampilkan bersama tautan sertifikat.
          </p>
          <a
            href={`/sertifikat/${encodeURIComponent(dipilih.certnum).replaceAll("%2F", "/")}`}
            target="_blank"
            rel="noreferrer"
            className="mt-2 inline-flex text-emerald-700 underline"
          >
            Lihat sertifikat →
          </a>
        </div>
      )}

      {state.pesan && (
        <p
          className={`rounded-lg px-3 py-2 text-sm ${
            state.ok ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-600"
          }`}
        >
          {state.pesan}
        </p>
      )}
      <button
        type="submit"
        disabled={pending || sertifikat.length === 0}
        className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
      >
        {pending ? "Mengirim…" : "Kirim Sertifikat"}
      </button>
    </form>
  );
}
