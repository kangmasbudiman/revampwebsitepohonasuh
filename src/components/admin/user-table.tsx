"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search, ChevronLeft, ChevronRight, ShieldOff } from "lucide-react";
import type { ApiMember } from "@/lib/api";
import { updateStatusMember, ubahPeranMember, hapusMember } from "@/lib/actions/member";
import { aturBypassOtp } from "@/lib/actions/otp-bypass";
import ConfirmSubmit from "@/components/admin/confirm-submit";
import RowsPerPage from "@/components/admin/rows-per-page";


const PERAN_BADGE: Record<number, { label: string; className: string }> = {
  0: { label: "Pengadopsi", className: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300" },
  1: { label: "Admin", className: "bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300" },
  2: { label: "Petugas", className: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300" },
};

/** Bypass OTP yang berlaku; sampai = teks waktu kedaluwarsa (null = tanpa batas). */
export type InfoBypass = { sampai: string | null; oleh: string };

type Filter = "semua" | "0" | "1" | "2" | "aktif" | "nonaktif" | "bypass";

const FILTERS: { value: Filter; label: string }[] = [
  { value: "semua", label: "Semua" },
  { value: "0", label: "Pengadopsi" },
  { value: "1", label: "Admin" },
  { value: "2", label: "Petugas" },
  { value: "aktif", label: "Aktif" },
  { value: "nonaktif", label: "Nonaktif" },
  { value: "bypass", label: "Bypass OTP" },
];

export default function UserTable({
  members,
  ownId,
  initialQuery = "",
  mitraIds = [],
  bypass = {},
}: {
  members: ApiMember[];
  ownId: number;
  initialQuery?: string;
  mitraIds?: number[];
  bypass?: Record<number, InfoBypass>;
}) {
  const mitraSet = useMemo(() => new Set(mitraIds), [mitraIds]);
  const [q, setQ] = useState(initialQuery);
  const [filter, setFilter] = useState<Filter>("semua");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(50);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return members.filter((m) => {
      if (needle && !m.name.toLowerCase().includes(needle) && !m.emaile.toLowerCase().includes(needle) && !m.hp.includes(needle)) {
        return false;
      }
      if (filter === "aktif") return m.aktif;
      if (filter === "nonaktif") return !m.aktif;
      if (filter === "bypass") return !!bypass[m.id];
      if (filter !== "semua") return String(m.admin) === filter;
      return true;
    });
  }, [members, q, filter, bypass]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const current = Math.min(page, totalPages);
  const rows = filtered.slice((current - 1) * perPage, current * perPage);

  return (
    <div className="mt-6 overflow-hidden rounded-2xl border border-emerald-100 pa-card shadow-sm dark:border-night-700">
      <div className="flex flex-wrap items-center gap-3 border-b border-emerald-100 px-4 py-3 dark:border-night-700">
        <div className="relative">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-zinc-400" />
          <input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="Cari nama / email / HP…"
            className="w-64 rounded-xl border border-zinc-200 bg-white py-2 pr-3 pl-9 text-sm text-zinc-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 dark:border-night-700 dark:bg-night-950 dark:text-zinc-100 dark:focus:border-emerald-400 dark:focus:ring-emerald-900/40"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => {
                setFilter(f.value);
                setPage(1);
              }}
              className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                filter === f.value
                  ? "pa-btn-primary text-white"
                  : "border border-emerald-200 dark:border-night-700 text-emerald-800 hover:bg-emerald-50 dark:text-emerald-300 dark:hover:bg-night-800"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <span className="ml-auto text-xs text-zinc-500 dark:text-zinc-400">
          {filtered.length.toLocaleString("id-ID")} user
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="pa-thead border-b border-emerald-100 text-xs uppercase tracking-wide dark:border-night-700">
            <tr>
              <th className="px-4 py-3">Member</th>
              <th className="px-4 py-3">Peran</th>
              <th className="px-4 py-3">Tanggal Daftar</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">OTP Login</th>
              <th className="px-4 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-emerald-50 dark:divide-night-800">
            {rows.map((m) => {
              const peran = PERAN_BADGE[m.admin] ?? PERAN_BADGE[0];
              const sendiri = m.id === ownId;
              const mitra = mitraSet.has(m.id);
              const wajibOtp = m.admin >= 1 || mitra;
              const bp = bypass[m.id];
              return (
                <tr key={m.id} className="hover:bg-emerald-50/50 dark:hover:bg-night-800/40">
                  <td className="px-4 py-3">
                    <p className="font-medium text-zinc-800 dark:text-zinc-100">{m.name}</p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">{m.emaile || "—"}</p>
                    {m.hp && <p className="text-xs text-zinc-400 dark:text-zinc-500">{m.hp}</p>}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${peran.className}`}>
                      {peran.label}
                    </span>
                    {mitra && (
                      <span className="ml-1 rounded-full bg-violet-100 px-2.5 py-1 text-xs font-semibold text-violet-800 dark:bg-violet-950/60 dark:text-violet-300">
                        Mitra
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-zinc-600 dark:text-zinc-300">{m.tanggal ?? "—"}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                        m.aktif
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                          : "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300"
                      }`}
                    >
                      {m.aktif ? "Aktif" : "Nonaktif"}
                    </span>
                  </td>
                  <td className="px-4 py-3" data-testid={`otp-${m.id}`}>
                    {!wajibOtp ? (
                      <span className="text-xs text-zinc-400 dark:text-zinc-500" title="Akun pengadopsi tidak memakai OTP">
                        —
                      </span>
                    ) : bp ? (
                      <div>
                        <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2.5 py-1 text-xs font-semibold text-orange-800 dark:bg-orange-950/60 dark:text-orange-300">
                          <ShieldOff className="h-3.5 w-3.5" aria-hidden />
                          Bypass aktif
                        </span>
                        <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                          {bp.sampai ? `s/d ${bp.sampai}` : "Tanpa batas waktu"}
                        </p>
                        {bp.oleh && (
                          <p className="text-[11px] text-zinc-400 dark:text-zinc-500">oleh {bp.oleh}</p>
                        )}
                        <form action={aturBypassOtp} className="mt-1.5">
                          <input type="hidden" name="idmember" value={m.id} />
                          <input type="hidden" name="nama" value={m.name} />
                          <input type="hidden" name="mode" value="mati" />
                          <ConfirmSubmit
                            message={`Matikan bypass OTP untuk ${m.name}? Login berikutnya kembali wajib kode OTP.`}
                            className="rounded-lg border border-emerald-200 px-2.5 py-1 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-50 dark:border-night-700 dark:text-emerald-300 dark:hover:bg-night-800"
                          >
                            Matikan bypass
                          </ConfirmSubmit>
                        </form>
                      </div>
                    ) : (
                      <form action={aturBypassOtp} className="flex flex-wrap items-center gap-1.5">
                        <span className="mr-1 text-xs text-zinc-500 dark:text-zinc-400">Wajib OTP</span>
                        <input type="hidden" name="idmember" value={m.id} />
                        <input type="hidden" name="mode" value="aktif" />
                        <select
                          name="durasi"
                          defaultValue="1"
                          aria-label={`Masa berlaku bypass OTP ${m.name}`}
                          data-testid={`bypass-durasi-${m.id}`}
                          className="rounded-lg border border-zinc-200 bg-white px-2 py-1 text-xs text-zinc-700 outline-none focus:border-emerald-500 dark:border-night-700 dark:bg-night-950 dark:text-zinc-200"
                        >
                          <option value="1">1 hari</option>
                          <option value="7">7 hari</option>
                          <option value="30">30 hari</option>
                          <option value="0">Tanpa batas</option>
                        </select>
                        <ConfirmSubmit
                          message={`Aktifkan bypass OTP untuk ${m.name}? Akun ini bisa login hanya dengan email & kata sandi, tanpa kode OTP, selama masa yang dipilih.`}
                          confirmLabel="Ya, Bypass"
                          className="rounded-lg border border-orange-200 px-2.5 py-1 text-xs font-semibold text-orange-700 transition-colors hover:bg-orange-50 dark:border-orange-900/60 dark:text-orange-300 dark:hover:bg-orange-950/40"
                        >
                          Bypass
                        </ConfirmSubmit>
                      </form>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/admin/user?kirim=${m.id}`}
                      className="mr-2 inline-block rounded-xl border border-emerald-200 px-3 py-1.5 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-50 dark:border-night-700 dark:text-emerald-300 dark:hover:bg-night-800"
                    >
                      Kirim Pesan
                    </Link>
                    <form action={updateStatusMember} className="inline">
                      <input type="hidden" name="idmember" value={m.id} />
                      <input type="hidden" name="aktif" value={m.aktif ? "0" : "1"} />
                      <input type="hidden" name="nama" value={m.name} />
                      {m.aktif ? (
                        <ConfirmSubmit
                          message={`Nonaktifkan akun ${m.name}? Akun ini tidak akan bisa login (web & mobile).`}
                          disabled={sendiri}
                          title={sendiri ? "Akun Anda sendiri" : undefined}
                          className="rounded-xl border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/40"
                        >
                          Nonaktifkan
                        </ConfirmSubmit>
                      ) : (
                        <button
                          type="submit"
                          disabled={sendiri}
                          title={sendiri ? "Akun Anda sendiri" : undefined}
                          className="rounded-xl border border-emerald-200 px-3 py-1.5 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-night-700 dark:text-emerald-300 dark:hover:bg-night-800"
                        >
                          Aktifkan
                        </button>
                      )}
                    </form>
                    {!sendiri && (
                      <form action={ubahPeranMember} className="mt-2 flex justify-end gap-1.5">
                        <input type="hidden" name="idmember" value={m.id} />
                        <input type="hidden" name="nama" value={m.name} />
                        <select
                          name="admin"
                          defaultValue={String(m.admin)}
                          aria-label={`Peran ${m.name}`}
                          data-testid={`peran-select-${m.id}`}
                          className="rounded-lg border border-zinc-200 bg-white px-2 py-1.5 text-xs text-zinc-700 outline-none focus:border-emerald-500 dark:border-night-700 dark:bg-night-950 dark:text-zinc-200"
                        >
                          <option value="0">Pengadopsi</option>
                          <option value="1">Admin</option>
                          <option value="2">Petugas</option>
                        </select>
                        <ConfirmSubmit
                          message={`Ubah peran ${m.name} ke peran yang dipilih?`}
                          className="rounded-lg border border-emerald-200 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-50 dark:border-night-700 dark:text-emerald-300 dark:hover:bg-night-800"
                        >
                          Simpan
                        </ConfirmSubmit>
                      </form>
                    )}
                    {!sendiri && (
                      <form action={hapusMember} className="mt-2">
                        <input type="hidden" name="idmember" value={m.id} />
                        <input type="hidden" name="nama" value={m.name} />
                        <ConfirmSubmit
                          message={`Hapus permanen akun ${m.name} (${m.emaile || "tanpa email"})? Tindakan ini TIDAK bisa dibatalkan — akun tidak bisa login lagi dan data keranjang & notifikasi ikut dihapus. Riwayat adopsi tetap tersimpan.`}
                          disabled={m.admin >= 1}
                          title={m.admin >= 1 ? "Akun admin/petugas tidak bisa dihapus — ubah perannya dulu" : undefined}
                          confirmLabel="Ya, Hapus Permanen"
                          className="flex w-full items-center justify-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/40"
                        >
                          Hapus
                        </ConfirmSubmit>
                      </form>
                    )}
                  </td>
                </tr>
              );
            })}
            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-zinc-500 dark:text-zinc-400">
                  Tidak ada user yang cocok.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-emerald-100 px-4 py-3 text-sm dark:border-night-700">
        <div className="flex flex-wrap items-center gap-4">
          <span className="text-xs text-zinc-500 dark:text-zinc-400">
            Hal {current} dari {totalPages}
          </span>
          <RowsPerPage
            value={perPage}
            onChange={(n) => {
              setPerPage(n);
              setPage(1);
            }}
          />
        </div>
        {totalPages > 1 && (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setPage(current - 1)}
              disabled={current <= 1}
              className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 px-3 py-1.5 text-xs font-medium text-emerald-800 transition-colors hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-night-700 dark:text-emerald-300 dark:hover:bg-night-800"
            >
              <ChevronLeft className="h-3.5 w-3.5" /> Sebelumnya
            </button>
            <button
              type="button"
              onClick={() => setPage(current + 1)}
              disabled={current >= totalPages}
              className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 px-3 py-1.5 text-xs font-medium text-emerald-800 transition-colors hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-night-700 dark:text-emerald-300 dark:hover:bg-night-800"
            >
              Berikutnya <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
