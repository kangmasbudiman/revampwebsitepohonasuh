"use client";

import { useEffect, useMemo, useState, useRef } from "react";
import { inputAdopsiMitra, inputAdopsiMitraSelf } from "@/lib/actions/mitra";
import { ambilDraftAdopsi, hapusDraftAdopsi, simpanDraftAdopsi } from "@/lib/actions/adopsi-draft";
import SubmitButton from "@/components/admin/submit-button";
import { type ProgramTreeMini } from "@/components/program-adopsi-pohon-list";
import { Trash2, Plus, Search, CheckCircle2, X } from "lucide-react";
import { namaDesa, rupiah } from "@/lib/format";

type Adopter = {
  id: string;
  nama: string;
  email: string;
  dur: number;
  tgl_adopt: string;
  memo: string;
};

const ASSET_ORIGIN = (process.env.API_BASE_URL ?? "").replace(/\/api\/?$/, "");

export default function MitraAdopsiKonsepForm({
  mitras,
  programs = [],
  selfMode = false,
  defaultProgramId = 0,
}: {
  mitras: { id: number; nama: string }[];
  programs?: { id: number; nama: string; mitraId: number }[];
  selfMode?: boolean;
  defaultProgramId?: number;
}) {
  const formAction = selfMode ? inputAdopsiMitraSelf : inputAdopsiMitra;
  const [mitraId, setMitraId] = useState(mitras[0]?.id ?? 0);
  const [programId, setProgramId] = useState(defaultProgramId);
  const [adopters, setAdopters] = useState<Adopter[]>([]);
  const [draft, setDraft] = useState({ nama: "", email: "", dur: 1, tgl_adopt: "", memo: "" });
  const [treeList, setTreeList] = useState<ProgramTreeMini[]>([]);
  const [chosen, setChosen] = useState<Record<string, string[]>>({}); // idpohon -> adopterIds
  const [treeQuery, setTreeQuery] = useState("");
  const [adopterQuery, setAdopterQuery] = useState("");
  const [draftSavedAt, setDraftSavedAt] = useState<string | null>(null);
  const [draftNotice, setDraftNotice] = useState<string | null>(null);
  const [adopterError, setAdopterError] = useState<string | null>(null);
  const [adopterPanelFor, setAdopterPanelFor] = useState<string | null>(null);
  const draftRestoredRef = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);

  const draftKey = `pa-adopsi-draft-${selfMode ? "self" : "admin"}-${mitraId}`;

  const modeDraft = selfMode ? "self" : "admin";
  const fmtSaved = (ms: number, oleh?: string) =>
    new Date(ms).toLocaleString("id-ID", { timeZone: "Asia/Jakarta", dateStyle: "medium", timeStyle: "short" }) +
    (oleh ? ` oleh ${oleh}` : "");

  // Draft disimpan di server (bisa dibuka dari perangkat mana pun). Dimuat
  // saat halaman dibuka / mitra diganti (mode admin) — hanya bila form masih
  // kosong agar isian yang sedang dikerjakan tidak tertimpa. Draft lama di
  // localStorage (sebelum fitur server) dipakai sebagai cadangan sekali.
  const isianRef = useRef({ adopters, chosen });
  useEffect(() => {
    isianRef.current = { adopters, chosen };
  }, [adopters, chosen]);
  useEffect(() => {
    let batal = false;
    (async () => {
      const kosong = isianRef.current.adopters.length === 0 && Object.keys(isianRef.current.chosen).length === 0;
      let d: {
        programId?: number; adopters?: unknown[]; chosen?: Record<string, string[]>;
        draft?: Record<string, unknown>; savedAt?: number | string; olehNama?: string;
      } | null = null;
      let dariBrowser = false;
      try {
        d = await ambilDraftAdopsi(modeDraft, mitraId);
      } catch {}
      if (!d) {
        try {
          const raw = localStorage.getItem(draftKey);
          if (raw) { d = JSON.parse(raw); dariBrowser = true; }
        } catch {}
      }
      if (batal) return;
      if (!d) { setDraftSavedAt(null); return; }
      setDraftSavedAt(
        dariBrowser
          ? `di browser ini${typeof d.savedAt === "string" ? ` (${d.savedAt})` : ""} — klik Simpan Draft agar tersimpan di server`
          : typeof d.savedAt === "number" ? fmtSaved(d.savedAt, d.olehNama) : "—",
      );
      if (!kosong) return;
      draftRestoredRef.current = true; // jangan hapus pilihan saat programId dipulihkan
      if (d.programId) setProgramId(d.programId);
      if (Array.isArray(d.adopters)) setAdopters(d.adopters as Adopter[]);
      if (d.chosen && typeof d.chosen === "object") setChosen(d.chosen);
      if (d.draft) setDraft({ nama: "", email: "", dur: 1, tgl_adopt: "", memo: "", ...(d.draft as Partial<typeof draft>) });
    })();
    return () => { batal = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mitraId]);

  const [menyimpanDraft, setMenyimpanDraft] = useState(false);
  const simpanDraft = async () => {
    setMenyimpanDraft(true);
    try {
      const res = await simpanDraftAdopsi(modeDraft, mitraId, { programId, adopters, chosen, draft });
      if (res.ok) {
        try { localStorage.removeItem(draftKey); } catch {}
        setDraftSavedAt(fmtSaved(res.savedAt));
        setDraftNotice("Draft tersimpan di server");
      } else {
        setDraftNotice(`Gagal menyimpan draft: ${res.pesan}`);
      }
    } catch {
      setDraftNotice("Gagal menyimpan draft — periksa koneksi Anda");
    } finally {
      setMenyimpanDraft(false);
    }
  };

  const hapusDraft = async () => {
    try { await hapusDraftAdopsi(modeDraft, mitraId); } catch {}
    try { localStorage.removeItem(draftKey); } catch {}
    setDraftSavedAt(null);
    setDraftNotice("Draft dihapus");
    // Refresh supaya seluruh state form ikut bersih (pohon, pengadopsi, program).
    window.location.reload();
  };

  // Notifikasi draft otomatis hilang setelah 3 detik.
  useEffect(() => {
    if (!draftNotice) return;
    const t = setTimeout(() => setDraftNotice(null), 3000);
    return () => clearTimeout(t);
  }, [draftNotice]);

  const today = new Date().toISOString().slice(0, 10);

  // Fetch pohon saat ganti program (async) — cancelled flag menghindarkan pembaruan stale
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!programId) {
        if (!cancelled) {
          setTreeList([]);
          if (!draftRestoredRef.current) setChosen({});
        }
        return;
      }
      if (!cancelled) {
        setTreeList([]);
        if (!draftRestoredRef.current) setChosen({});
      }
      try {
        const res = await fetch(`/api/program-pohon?program_id=${programId}`, { cache: "no-store" });
        if (!res.ok) return;
        const json = await res.json();
        if (cancelled) return;
        const items: ProgramTreeMini[] = Array.isArray(json?.data) ? (json.data as ProgramTreeMini[]) : [];
        setTreeList(items.filter((t) => t.status === "reserved"));
      } catch {
        if (!cancelled) setTreeList([]);
      }
    })();
    return () => { cancelled = true; };
  }, [programId]);

  // Validasi email sederhana
  const emailOk = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e.trim());

  const addAdopter = () => {
    const nama = draft.nama.trim();
    const email = draft.email.trim().toLowerCase();
    if (nama.length < 3 || !emailOk(email)) return;
    if (adopters.some((a) => a.email === email)) {
      setAdopterError(`Email ${email} sudah ada di daftar pengadopsi — tidak boleh ditambahkan dua kali.`);
      return;
    }
    setAdopterError(null);
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setAdopters((prev) => [...prev, { id, nama, email, dur: Math.max(1, draft.dur || 1), tgl_adopt: draft.tgl_adopt || today, memo: draft.memo.trim() }]);
    setDraft({ nama: "", email: "", dur: 1, tgl_adopt: "", memo: "" });
  };

  const removeAdopter = (id: string) => {
    setAdopters((prev) => prev.filter((a) => a.id !== id));
    // lepas penugasan pohon yang terhubung dengan pengadopsi itu
    setChosen((prev) => {
      const next: Record<string, string[]> = {};
      for (const [k, v] of Object.entries(prev)) {
        next[k] = (v ?? []).filter((x) => x !== id);
      }
      return next;
    });
  };

  const togglePohon = (code: string) => {
    setChosen((prev) => {
      if (Object.prototype.hasOwnProperty.call(prev, code)) {
        const next = { ...prev };
        delete next[code];
        return next;
      }
      // pohon dicentang tanpa pengadopsi — admin yang memilih manual nanti
      return { ...prev, [code]: [] };
    });
  };

  const toggleAdopterForPohon = (code: string, adopterId: string) => {
    setChosen((prev) => {
      const cur = prev[code] ?? [];
      const has = cur.includes(adopterId);
      const nextIds = has ? cur.filter((x) => x !== adopterId) : [...cur, adopterId];
      const next = { ...prev };
      if (nextIds.length === 0) {
        delete next[code];
      } else {
        next[code] = nextIds;
      }
      return next;
    });
  };

  const itemsJson = useMemo(() => {
    const list: { idpohon: string; nama: string; email: string; dur: number; tgl_adopt: string; memo: string }[] = [];
    for (const [idpohon, adopterIds] of Object.entries(chosen)) {
      for (const adopterId of adopterIds) {
        const a = adopters.find((x) => x.id === adopterId);
        if (!a) continue;
        list.push({ idpohon, nama: a.nama, email: a.email, dur: a.dur, tgl_adopt: a.tgl_adopt, memo: a.memo });
      }
    }
    return JSON.stringify(list);
  }, [chosen, adopters]);

  const pilihanPohonCount = Object.keys(chosen).length;
  const assignedCount = Object.values(chosen).reduce((sum, ids) => sum + (ids?.length ?? 0), 0);

  const selectedProgram = programs.find((p) => p.id === programId);
  const filteredTrees = useMemo(() => {
    const needle = treeQuery.trim().toLowerCase();
    if (!needle) return treeList;
    return treeList.filter((t) =>
      [t.idpohon, t.localName, t.species ?? "", t.desa ?? ""].join(" ").toLowerCase().includes(needle),
    );
  }, [treeList, treeQuery]);

  return (
    <>
      {draftNotice && (
        <div className="fixed right-4 top-16 z-[80] flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800 shadow-lg dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
          <CheckCircle2 className="h-4 w-4" aria-hidden /> {draftNotice}
        </div>
      )}
      <form
        ref={formRef}
        action={formAction}
        // Draft server dihapus oleh server action setelah input berhasil
        // (bila gagal, draft tetap ada). Sisa draft lama di browser dibuang.
        onSubmit={() => { try { localStorage.removeItem(draftKey); } catch {} }}
        encType="multipart/form-data"
        className="space-y-6"
      >
      <input type="hidden" name="mitra_id" value={mitraId} />
      <input type="hidden" name="program_id" value={programId} />
      <input type="hidden" name="items" value={itemsJson} />

      {/* 2 kolom — gaya "Petugas & Desa | Order Tagging" */}
      <div className="grid gap-6 xl:grid-cols-4">
        {/* KOLOM KIRI — mitra + program + data pengadopsi */}
        <div className="space-y-6 xl:col-span-1">
          {/* Mitra (mode admin) */}
          {!selfMode && (
            <div className="rounded-2xl border border-emerald-100 pa-card p-5 shadow-sm dark:border-night-700">
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">Mitra</label>
              <select value={mitraId} onChange={(e) => { setMitraId(Number(e.target.value)); setProgramId(0); }} className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm dark:border-night-700 dark:bg-night-950 dark:text-zinc-100">
                {mitras.map((m) => (
                  <option key={m.id} value={m.id}>{m.nama}</option>
                ))}
              </select>
            </div>
          )}

          {/* Pilih program */}
          <div className="rounded-2xl border border-emerald-100 pa-card p-5 shadow-sm dark:border-night-700">
            <label className="flex items-center justify-between gap-3">
              <span className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">Program (opsional)</span>
              {selectedProgram && (
                <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-bold text-emerald-800">{adopters.length} pengadopsi · {pilihanPohonCount} pohon dipilih</span>
              )}
            </label>
            <select value={programId} onChange={(e) => { setProgramId(Number(e.target.value)); setChosen({}); setTreeList([]); }} className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm dark:border-night-700 dark:bg-night-950 dark:text-zinc-100">
              <option value={0}>— Tanpa program —</option>
              {programs.filter((p) => p.mitraId === mitraId).map((p) => (
                <option key={p.id} value={p.id}>{p.nama}</option>
              ))}
            </select>
          </div>

          {/* Langkah 1 — Data Pengadopsi */}
          <div className="rounded-2xl border border-emerald-100 pa-card p-5 shadow-sm dark:border-night-700">
            <h3 className="flex items-center gap-2 font-semibold text-emerald-800 dark:text-emerald-200">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600 text-[11px] font-bold text-white">1</span>Data Pengadopsi
            </h3>
            <p className="mt-0.5 text-[11px] text-zinc-500">Isi nama & email orang yang mengadopsi dulu. Satu orang bisa mengadopsi banyak pohon.</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">Nama Pengadopsi</span>
                <input value={draft.nama} onChange={(e) => setDraft({ ...draft, nama: e.target.value })} placeholder="mis. Budi Santoso" className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm dark:border-night-700 dark:bg-night-950 dark:text-zinc-100" />
              </label>
              <label className="block">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">Email Pengadopsi</span>
                <input type="email" value={draft.email} onChange={(e) => setDraft({ ...draft, email: e.target.value })} placeholder="mis. budi@email.com" className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm dark:border-night-700 dark:bg-night-950 dark:text-zinc-100" />
              </label>
              <label className="block">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">Durasi Adopsi (tahun)</span>
                <input type="number" min={1} max={10} value={draft.dur} onChange={(e) => setDraft({ ...draft, dur: Number(e.target.value) || 1 })} placeholder="mis. 1" className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm dark:border-night-700 dark:bg-night-950 dark:text-zinc-100" />
                <span className="mt-1 block text-[10px] text-zinc-400">Berapa lama pohon diadopsi</span>
              </label>
              <label className="block">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">Tanggal Adopsi</span>
                <input type="date" value={draft.tgl_adopt} onChange={(e) => setDraft({ ...draft, tgl_adopt: e.target.value })} className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm dark:border-night-700 dark:bg-night-950 dark:text-zinc-100" />
                <span className="mt-1 block text-[10px] text-zinc-400">Tanggal pohon resmi diadopsi</span>
              </label>
              <label className="block sm:col-span-2">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">Pesan / Memo <span className="font-normal normal-case text-zinc-400">(opsional)</span></span>
                <input value={draft.memo} onChange={(e) => setDraft({ ...draft, memo: e.target.value })} placeholder="mis. hadiah ultah untuk kampung, memo untuk pengadopsi" className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm dark:border-night-700 dark:bg-night-950 dark:text-zinc-100" />
              </label>
            </div>
            <button type="button" onClick={addAdopter} disabled={!draft.nama.trim() || !emailOk(draft.email)} className="mt-2 inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 px-4 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-night-700 dark:text-emerald-300">
              <Plus className="h-4 w-4" aria-hidden />Tambah Pengadopsi
            </button>
            {adopterError && (
              <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600 dark:bg-red-950/40 dark:text-red-300">{adopterError}</p>
            )}

            {adopters.length > 0 && (
              <ul className="mt-3 space-y-2">
                {adopters.map((a) => (
                  <li key={a.id} className="flex items-start gap-3 rounded-xl border border-emerald-100 bg-emerald-50/50 p-3 dark:border-night-700 dark:bg-night-800/40">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-emerald-950 dark:text-emerald-100">{a.nama}</p>
                      <p className="truncate text-[11px] text-zinc-500">{a.email}</p>
                      <p className="mt-0.5 text-[10px] text-zinc-500">{a.dur} thn{a.tgl_adopt ? ` · ${a.tgl_adopt}` : ""}{a.memo ? ` · ${a.memo}` : ""}</p>
                    </div>
                    <button type="button" onClick={() => removeAdopter(a.id)} aria-label="Hapus pengadopsi" className="rounded-lg p-1.5 text-red-500 transition hover:bg-red-50 dark:hover:bg-night-800">
                      <Trash2 className="h-4 w-4" aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* KOLOM KANAN — pohon yang diadopsi */}
        <div className="xl:col-span-3 rounded-2xl border border-emerald-100 pa-card p-5 shadow-sm dark:border-night-700">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-100 pb-3 dark:border-night-700">
            <h3 className="flex items-center gap-2 font-semibold text-emerald-800 dark:text-emerald-200">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600 text-[11px] font-bold text-white">2</span>Pohon yang Diadopsi
            </h3>
            <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-bold text-emerald-800">{pilihanPohonCount} pohon dipilih</span>
          </div>

          {!programId ? (
            <p className="mt-4 rounded-xl border border-dashed border-emerald-200 bg-emerald-50/30 px-4 py-6 text-center text-xs text-zinc-500">Pilih program dulu untuk melihat pohon di dalamnya.</p>
          ) : treeList.length === 0 ? (
            <p className="mt-4 rounded-xl border border-dashed border-emerald-200 bg-emerald-50/30 px-4 py-6 text-center text-xs text-zinc-500">Belum ada pohon tersedia (belum diadopsi) di program ini.</p>
          ) : (
            <>
              <label className="relative mt-3 block">
                <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-zinc-400" aria-hidden />
                <input
                  value={treeQuery}
                  onChange={(e) => setTreeQuery(e.target.value)}
                  placeholder="Cari ID pohon / nama / desa…"
                  className="w-full rounded-xl border border-zinc-200 bg-white py-2 pr-3 pl-9 text-sm outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100 dark:border-night-700 dark:bg-night-950 dark:text-zinc-100"
                  aria-label="Cari pohon"
                />
              </label>
              <p className="mt-2 text-[11px] text-zinc-500">Centang pohon, lalu centang pengadopsinya — bisa lebih dari satu <strong>(1 pohon diadopsi banyak pengadopsi)</strong>. Satu pengadopsi bisa mengadopsi banyak pohon.</p>
              {adopters.length === 0 && (
                <p className="mt-1 inline-flex items-center gap-1.5 rounded-lg bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                  ⚠️ Tambahkan data pengadopsi dulu — setelah itu baru bisa memcentang pohon.
                </p>
              )}
              <ul className="mt-3 max-h-[560px] space-y-2 overflow-y-auto pr-1">
                {filteredTrees.map((t) => {
                  const pickedIds = chosen[t.idpohon] ?? [];
                  const picked = Object.prototype.hasOwnProperty.call(chosen, t.idpohon);
                  return (
                    <li key={t.idpohon} className={`overflow-hidden rounded-xl border transition ${picked ? "border-emerald-500 bg-emerald-50/60 ring-2 ring-emerald-200" : "border-emerald-100 bg-white hover:border-emerald-200 dark:bg-night-900 dark:hover:border-night-600"}`}>
                      <div className="flex items-center gap-2 sm:gap-3 p-2">
                        <label className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center">
                          <input type="checkbox" checked={picked} onChange={() => togglePohon(t.idpohon)} className="h-5 w-5 accent-emerald-600" aria-label={`Pilih ${t.idpohon}`} />
                        </label>
                        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-emerald-50 sm:h-16 sm:w-16">
                          {t.photoUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={t.photoUrl.startsWith("http") ? t.photoUrl : `${ASSET_ORIGIN}/${t.photoUrl.replace(/^\//, "")}`} alt={t.localName} className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
                          ) : (
                            <span className="absolute inset-0 flex items-center justify-center text-xl">🌳</span>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="flex flex-wrap items-center gap-1.5">
                            <span className="truncate text-xs font-bold text-emerald-950 dark:text-emerald-100">{t.localName}</span>
                            <span className="rounded bg-emerald-50 px-2 py-1 font-mono text-[13px] font-bold text-emerald-800 dark:bg-night-800 dark:text-emerald-300">{t.idpohon}</span>
                            <span className="rounded bg-amber-400 px-1.5 py-0.5 text-[8px] font-bold text-amber-900">Dipesan</span>
                          </p>
                          <p className="mt-0.5 text-[10px] text-zinc-500">{namaDesa(t.desa)}{t.diameterCm ? ` · Ø ${t.diameterCm} cm` : ""}{t.heightM ? ` · T ${t.heightM} m` : ""}</p>
                          <p className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300">{rupiah(t.harga ?? 0)}</p>
                        </div>
                      </div>
                      {picked && (
                        <div className="border-t border-emerald-100 bg-emerald-50/50 px-3 py-2 dark:border-night-700 dark:bg-night-800/40">
                          <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setAdopterQuery("");
                                setAdopterPanelFor(adopterPanelFor === t.idpohon ? null : t.idpohon);
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-white px-2 py-1 text-[10px] font-bold text-emerald-800 hover:bg-emerald-50 dark:border-night-700 dark:bg-night-900 dark:text-emerald-200"
                            >
                              Diadopsi oleh: <strong>{pickedIds.length} orang</strong>
                              <span className={`text-[9px] transition-transform ${adopterPanelFor === t.idpohon ? "rotate-180" : ""}`}>▾</span>
                            </button>
                            {pickedIds.map((aid) => {
                              const a = adopters.find((x) => x.id === aid);
                              return a ? (
                                <span key={aid} className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-semibold text-white">{a.nama}</span>
                              ) : null;
                            })}
                          </div>
                          {adopterPanelFor === t.idpohon && (
                            <div className="rounded-lg border border-emerald-100 bg-white p-2 dark:border-night-700 dark:bg-night-900">
                              <div className="mb-1.5 flex items-center justify-between gap-2">
                                <p className="text-[10px] font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">Pilih pengadopsi</p>
                                <button
                                  type="button"
                                  onClick={() => setAdopterPanelFor(null)}
                                  className="rounded-md p-0.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-night-800"
                                  aria-label="Tutup daftar pengadopsi"
                                >
                                  <X className="h-3.5 w-3.5" aria-hidden />
                                </button>
                              </div>
                              {adopters.length === 0 ? (
                                <p className="rounded-lg border border-dashed border-amber-200 px-2 py-3 text-center text-[11px] text-amber-700">Tambahkan pengadopsi di kolom kiri dulu.</p>
                              ) : (
                                <>
                                  <label className="relative mb-1.5 block">
                                    <Search className="pointer-events-none absolute top-1.5 left-2 h-3.5 w-3.5 text-zinc-400" aria-hidden />
                                    <input
                                      value={adopterQuery}
                                      onChange={(e) => setAdopterQuery(e.target.value)}
                                      placeholder="Cari pengadopsi…"
                                      className="w-full rounded-lg border border-zinc-200 bg-white py-1 pr-2 pl-7 text-[11px] outline-none focus:border-emerald-400 dark:border-night-700 dark:bg-night-950 dark:text-zinc-100"
                                    />
                                  </label>
                                  <div className="max-h-40 space-y-1 overflow-y-auto rounded-lg border border-emerald-100 bg-white p-1.5 dark:border-night-700 dark:bg-night-900">
                                    {adopters
                                      .filter((a) => `${a.nama} ${a.email}`.toLowerCase().includes(adopterQuery.trim().toLowerCase()))
                                      .map((a) => {
                                        const on = pickedIds.includes(a.id);
                                        const initials = a.nama.split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? "").join("");
                                        return (
                                          <label key={a.id} className={`flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 transition ${on ? "bg-emerald-50 dark:bg-emerald-950/30" : "hover:bg-emerald-50/70"}`}>
                                            <input type="checkbox" checked={on} onChange={() => toggleAdopterForPohon(t.idpohon, a.id)} className="h-4 w-4 shrink-0 accent-emerald-600" />
                                            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[9px] font-bold text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-200">{initials}</span>
                                            <span className="min-w-0 flex-1 truncate text-[11px] font-semibold text-emerald-950 dark:text-emerald-100">
                                              {a.nama} <span className="font-normal text-zinc-500">· {a.email}</span>
                                            </span>
                                            {on && <span className="shrink-0 text-[10px] font-bold text-emerald-600">✓</span>}
                                          </label>
                                        );
                                      })}
                                  </div>
                                </>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
              {filteredTrees.length === 0 && (
                <p className="mt-2 rounded-xl border border-dashed border-emerald-200 px-4 py-8 text-center text-xs text-zinc-500">
                  Tidak ada pohon cocok dengan “{treeQuery}”.
                </p>
              )}
            </>
          )}
        </div>
      </div>

      {/* Draft + Final */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm dark:border-night-700">
        <div className="text-xs text-zinc-600 dark:text-zinc-300">
          <p className="font-semibold text-emerald-900 dark:text-emerald-200">{pilihanPohonCount} pohon · {adopters.length} pengadopsi</p>
          <p className="mt-0.5 text-[10px] text-zinc-400">
            {draftSavedAt ? `Draft tersimpan ${draftSavedAt}` : "Belum ada draft tersimpan"}
          </p>
          {pilihanPohonCount > 0 && assignedCount === 0 && (
            <p className="mt-0.5 text-[10px] font-semibold text-amber-700">Pohon belum ditugaskan — klik tombol &quot;Diadopsi oleh&quot; di baris pohon</p>
          )}
          <p className="mt-0.5 text-[10px] text-zinc-400">Final: data dikirim ke admin untuk diverifikasi.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={simpanDraft}
            disabled={menyimpanDraft}
            className="rounded-xl border border-emerald-200 px-4 py-3 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 disabled:cursor-wait disabled:opacity-60 dark:border-night-700 dark:text-emerald-300"
          >
            {menyimpanDraft ? "Menyimpan…" : "Simpan Draft"}
          </button>
          {draftSavedAt && (
            <button
              type="button"
              onClick={hapusDraft}
              className="rounded-xl border border-zinc-200 px-4 py-3 text-xs font-semibold text-zinc-500 hover:bg-zinc-50 dark:border-night-700"
            >
              Hapus Draft
            </button>
          )}
          <SubmitButton pendingLabel="Mengirim final…" disabled={assignedCount === 0} className="rounded-xl bg-emerald-600 px-6 py-3.5 text-sm font-bold text-white shadow hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40">
            Finalisir &amp; Kirim {assignedCount} Adopsi
          </SubmitButton>
        </div>
      </div>
    </form>
    </>
  );
}

