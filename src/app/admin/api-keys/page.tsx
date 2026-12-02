import { requireAdminLevel } from "@/lib/guard";
import { apiGet } from "@/lib/api";
import { revokeApiKey } from "@/lib/actions/api-keys";
import ApiKeyForm from "@/components/admin/api-key-form";
import ApiDocs from "@/components/admin/api-docs";
import ConfirmSubmit from "@/components/admin/confirm-submit";
import { KeyRound } from "lucide-react";

export const metadata = { title: "Kelola API" };

type ApiKey = {
  id: number;
  nama: string;
  scopes: string[];
  created_by: number | null;
  last_used_at: string | null;
  expires_at: string | null;
  revoked_at: string | null;
  created_at: string;
};

export default async function AdminApiKeysPage() {
  await requireAdminLevel();

  let keys: ApiKey[] = [];
  try {
    const res = await apiGet<{ value?: string | number; data?: ApiKey[] }>("api/admin/tokens", {
      "X-Admin-Key": process.env.ADMIN_API_KEY ?? "",
    });
    keys = Array.isArray(res.data) ? res.data : [];
  } catch {
    keys = [];
  }

  return (
    <main className="w-full px-6 py-8 lg:px-10">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-night-800">
          <KeyRound className="h-5 w-5" />
        </span>
        <div>
          <h1 className="text-2xl font-bold pa-hgrad">Kelola API</h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Buat token untuk mengakses data adopsi, pemantauan, ringkasan, dan user lewat REST API.
          </p>
        </div>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <section className="rounded-2xl border border-emerald-100 pa-card p-5 shadow-sm dark:border-night-700">
          <h2 className="text-sm font-bold text-emerald-950 dark:text-white">Buat Token Baru</h2>
          <p className="mt-1 text-xs text-zinc-500">
            Token hanya ditampilkan sekali. Simpan di tempat aman.
          </p>
          <div className="mt-4">
            <ApiKeyForm />
          </div>
        </section>

        <section className="lg:col-span-2">
          <div className="overflow-x-auto rounded-2xl border border-emerald-100 pa-card shadow-sm dark:border-night-700">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="pa-thead border-b border-emerald-100 text-xs uppercase tracking-wide dark:border-night-700">
                <tr>
                  <th className="px-4 py-3">Nama</th>
                  <th className="px-4 py-3">Scope</th>
                  <th className="px-4 py-3">Berlaku sampai</th>
                  <th className="px-4 py-3">Terakhir dipakai</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-emerald-50 dark:divide-night-800">
                {keys.map((k) => (
                  <tr key={k.id} className={k.revoked_at ? "opacity-50" : ""}>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-emerald-950 dark:text-white">{k.nama}</p>
                      <p className="font-mono text-[10px] text-zinc-400">#{k.id}</p>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {k.scopes.map((s) => (
                          <span
                            key={s}
                            className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-night-800"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                      {k.revoked_at && (
                        <span className="mt-1 inline-block text-[10px] font-bold text-red-600">DICABUT</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-zinc-500">
                      {k.expires_at ? new Date(k.expires_at).toLocaleString("id-ID") : "Selamanya"}
                    </td>
                    <td className="px-4 py-3 text-xs text-zinc-500">
                      {k.last_used_at ? new Date(k.last_used_at).toLocaleString("id-ID") : "—"}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {!k.revoked_at && (
                        <form action={revokeApiKey}>
                          <input type="hidden" name="id" value={k.id} />
                          <ConfirmSubmit
                            message={`Cabut token "${k.nama}"? Integrasi yang memakainya akan berhenti bekerja.`}
                            className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                          >
                            Cabut
                          </ConfirmSubmit>
                        </form>
                      )}
                    </td>
                  </tr>
                ))}
                {keys.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-zinc-500">
                      Belum ada token API.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="mt-4 rounded-2xl border border-emerald-100 bg-emerald-50/60 p-4 text-xs text-zinc-600 dark:border-night-700 dark:bg-night-900/40 dark:text-zinc-400">
            <p className="font-semibold text-emerald-800 dark:text-emerald-300">Cara pakai:</p>
            <code className="mt-2 block break-all rounded-lg bg-white px-3 py-2 text-[11px] text-emerald-900 dark:bg-night-950 dark:text-emerald-200">
              Authorization: Bearer &lt;token&gt;
            </code>
            <p className="mt-2">
              Endpoint: <code>/api/integrasi/adopsi</code>, <code>/api/integrasi/pemantauan</code>,{" "}
              <code>/api/integrasi/ringkasan</code>, <code>/api/integrasi/user</code>.
              Parameter opsional: <code>page</code> &amp; <code>per_page</code> (maks 100).
            </p>
          </div>
        </section>
      </div>

      <ApiDocs />
    </main>
  );
}
