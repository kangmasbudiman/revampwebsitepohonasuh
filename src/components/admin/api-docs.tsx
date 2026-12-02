import { BookOpen, KeyRound, ShieldAlert } from "lucide-react";

const ENDPOINTS = [
  {
    path: "/integrasi/adopsi",
    scope: "adopsi",
    desc: "Riwayat adopsi pohon beserta pengadopsi, harga, tanggal, dan nomor sertifikat.",
    fields: "id, idpohon, desa, pengasuh, nama_adopsi, email, price, cur, tgl_adopt, certnum, dur, memo, proses, invoice, tgl_exp, nama_member",
  },
  {
    path: "/integrasi/pemantauan",
    scope: "pemantauan",
    desc: "Foto tagging dan catatan pemantauan lapangan per pohon.",
    fields: "id, idpohon, tanggal, foto, keterangan, idmember, caption, idadopsi, urlGambar, localname, desa",
  },
  {
    path: "/integrasi/ringkasan",
    scope: "ringkasan",
    desc: "Total dana adopsi, dana & jumlah pohon tahun berjalan, serta jumlah pohon tersedia/teradopsi.",
    fields: "total_dana, tahun, dana_tahun_ini, pohon_tahun_ini, pohon.{tersedia,teradopsi,total}",
  },
  {
    path: "/integrasi/user",
    scope: "user",
    desc: "Daftar member/akun tanpa data kata sandi.",
    fields: "id, name, emaile, hp, admin, aktif, mitra_id, confirmed, created_at",
  },
];

const codeCls =
  "mt-2 block overflow-x-auto rounded-xl bg-night-950 px-3 py-3 text-[11px] leading-relaxed text-emerald-200";

export default function ApiDocs() {
  return (
    <details className="mt-6 rounded-2xl border border-emerald-100 pa-card p-5 shadow-sm dark:border-night-700">
      <summary className="flex cursor-pointer items-center gap-2 text-sm font-bold text-emerald-950 dark:text-white">
        <BookOpen className="h-4 w-4 text-emerald-600" /> Dokumentasi Penggunaan API
      </summary>

      <div className="mt-5 space-y-5 text-sm text-zinc-600 dark:text-zinc-300">
        <section>
          <h3 className="font-bold text-emerald-900 dark:text-emerald-300">1. Autentikasi</h3>
          <p className="mt-1 text-xs">
            Setiap request wajib mengirim token di header <code>Authorization</code> dengan skema Bearer.
          </p>
          <pre className={codeCls}>Authorization: Bearer pa_live_xxxxxxxxxxxxxxxx</pre>
          <p className="mt-2 text-xs">
            Base URL: <code>https://rest.pohonasuh.io/api</code>. Token dibuat di halaman ini, hanya
            ditampilkan sekali, dan disimpan sebagai hash di server.
          </p>
        </section>

        <section>
          <h3 className="font-bold text-emerald-900 dark:text-emerald-300">2. Endpoint</h3>
          <div className="mt-2 overflow-x-auto rounded-xl border border-emerald-100 dark:border-night-700">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead className="bg-emerald-50 text-emerald-800 dark:bg-night-800 dark:text-emerald-200">
                <tr>
                  <th className="px-3 py-2">Method</th>
                  <th className="px-3 py-2">Endpoint</th>
                  <th className="px-3 py-2">Scope</th>
                  <th className="px-3 py-2">Keterangan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-emerald-50 dark:divide-night-800">
                {ENDPOINTS.map((e) => (
                  <tr key={e.path}>
                    <td className="px-3 py-2 font-bold text-emerald-700">GET</td>
                    <td className="px-3 py-2 font-mono">{e.path}</td>
                    <td className="px-3 py-2">
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700 dark:bg-night-800">
                        {e.scope}
                      </span>
                    </td>
                    <td className="px-3 py-2">{e.desc}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section>
          <h3 className="font-bold text-emerald-900 dark:text-emerald-300">3. Parameter halaman</h3>
          <p className="mt-1 text-xs">
            Endpoint <code>adopsi</code>, <code>pemantauan</code>, dan <code>user</code> menerima:
          </p>
          <pre className={codeCls}>?page=1&per_page=50</pre>
          <p className="mt-2 text-xs">
            <code>per_page</code> maksimal 100. Endpoint <code>ringkasan</code> tidak memakai pagination.
          </p>
        </section>

        <section>
          <h3 className="font-bold text-emerald-900 dark:text-emerald-300">4. Contoh request</h3>
          <pre className={codeCls}>
{`curl -H "Authorization: Bearer pa_live_xxx" \\
  "https://rest.pohonasuh.io/api/integrasi/adopsi?page=1&per_page=50"`}
          </pre>
        </section>

        <section>
          <h3 className="font-bold text-emerald-900 dark:text-emerald-300">5. Contoh respons</h3>
          <pre className={codeCls}>
{`{
  "value": "200",
  "page": 1,
  "per_page": 50,
  "total": 11089,
  "data": [ { "id": 12034, "idpohon": "ATM0246", "certnum": "042/HKM-ATM/2026" } ]
}`}
          </pre>
          <p className="mt-2 text-xs">Field yang tersedia per endpoint:</p>
          <ul className="mt-1 space-y-1 text-xs">
            {ENDPOINTS.map((e) => (
              <li key={e.path}>
                <code>{e.path}</code> → {e.fields}
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h3 className="flex items-center gap-2 font-bold text-emerald-900 dark:text-emerald-300">
            <ShieldAlert className="h-4 w-4" /> 6. Error & keamanan
          </h3>
          <ul className="mt-1 space-y-1 text-xs">
            <li><code>401</code> — token tidak ada, tidak dikenal, atau sudah dicabut.</li>
            <li><code>403</code> — token tidak memiliki scope yang dibutuhkan endpoint.</li>
            <li>Token bisa diberi masa berlaku 7/30/90 hari atau tanpa batas. Token kedaluwarsa ditolak dengan <code>401</code>.</li>
            <li>Token dicabut langsung berhenti berfungsi; <code>last_used_at</code> dicatat tiap pemakaian.</li>
            <li>Jangan menyimpan token di kode publik atau repository. Simpan di environment variable/server.</li>
          </ul>
        </section>

        <section className="flex items-start gap-2 rounded-xl bg-emerald-50/70 p-3 text-xs dark:bg-night-900/40">
          <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <p>
            Token baru hanya muncul sekali saat dibuat. Jika hilang, buat token baru lalu cabut token lama.
          </p>
        </section>
      </div>
    </details>
  );
}
