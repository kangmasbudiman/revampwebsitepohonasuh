"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy } from "lucide-react";
import { buatApiKey, type ApiKeyState } from "@/lib/actions/api-keys";

const SCOPES = [
  { value: "adopsi", label: "Data Adopsi" },
  { value: "pemantauan", label: "Pemantauan / Foto Tagging" },
  { value: "ringkasan", label: "Ringkasan & Dana" },
  { value: "user", label: "Data User" },
];

export default function ApiKeyForm() {
  const router = useRouter();
  const [state, action, pending] = useActionState<ApiKeyState, FormData>(buatApiKey, {});
  const [tersalin, setTersalin] = useState(false);

  useEffect(() => {
    if (state.token) router.refresh();
  }, [state.token, router]);

  return (
    <form action={action} className="space-y-4">
      <div>
        <label htmlFor="nama-api" className="block text-sm font-medium text-zinc-700 dark:text-zinc-200">
          Nama API / aplikasi
        </label>
        <input
          id="nama-api"
          name="nama"
          required
          placeholder="Mis. Sistem Internal_deskripsi"
          className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 dark:border-night-700 dark:bg-night-950 dark:text-zinc-100"
        />
      </div>

      <div>
        <p className="text-sm font-medium text-zinc-700 dark:text-zinc-200">Akses data (scope)</p>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {SCOPES.map((s) => (
            <label
              key={s.value}
              className="flex items-center gap-2 rounded-xl border border-zinc-200 px-3 py-2 text-sm text-zinc-700 dark:border-night-700 dark:text-zinc-300"
            >
              <input
                type="checkbox"
                name="scopes"
                value={s.value}
                defaultChecked
                className="h-4 w-4 rounded accent-emerald-600"
              />
              {s.label}
            </label>
          ))}
        </div>
      </div>

      <div>
        <label htmlFor="expiry" className="block text-sm font-medium text-zinc-700 dark:text-zinc-200">
          Masa berlaku token
        </label>
        <select
          id="expiry"
          name="expiry_days"
          defaultValue="30"
          className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 dark:border-night-700 dark:bg-night-950 dark:text-zinc-100"
        >
          <option value="7">7 hari</option>
          <option value="30">30 hari</option>
          <option value="90">90 hari</option>
          <option value="0">Tidak pernah kedaluwarsa</option>
        </select>
      </div>

      {state.error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{state.error}</p>
      )}

      {state.token && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
          <p className="text-xs font-semibold text-emerald-800">
            Token berhasil dibuat — salin sekarang (tidak ditampilkan lagi)
          </p>
          <div className="mt-2 flex items-center gap-2">
            <code className="min-w-0 flex-1 truncate rounded-lg bg-white px-3 py-2 text-xs text-emerald-900">
              {state.token}
            </code>
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(state.token!);
                  setTersalin(true);
                  window.setTimeout(() => setTersalin(false), 2000);
                } catch {}
              }}
              className="inline-flex h-10 items-center gap-1 rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white"
            >
              {tersalin ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {tersalin ? "Tersalin" : "Salin"}
            </button>
          </div>
          <p className="mt-2 text-[11px] text-emerald-700">
            Scope: {state.scopes?.join(", ")}
            {state.expiresAt ? ` · Berlaku sampai ${state.expiresAt}` : " · Tanpa masa berlaku"}
          </p>
        </div>
      )}

      <button
        type="submit"
        disabled={pending}
        className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
      >
        {pending ? "Membuat…" : "Buat Token API"}
      </button>
    </form>
  );
}
