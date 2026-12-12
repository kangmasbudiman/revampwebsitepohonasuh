"use client";

// Grafik halaman Status Pohon: donat komposisi status + bar bertumpuk per
// lokasi. Sumber: hitungan per desa dari getdesa (adopted / available /
// total); sisa = dipesan, beku, atau status lain.

import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const AXIS_TICK = { fill: "#94a3b8", fontSize: 11 };
const TOOLTIP_STYLE = {
  background: "rgba(15, 23, 42, 0.92)",
  color: "#f8fafc",
  border: "none",
  borderRadius: 12,
  fontSize: 12,
} as const;

const SERI = [
  { key: "diadopsi", label: "Diadopsi", warna: "#059669" },
  { key: "tersedia", label: "Tersedia", warna: "#6ee7b7" },
  { key: "lainnya", label: "Dipesan / beku / lainnya", warna: "#f59e0b" },
] as const;

export type TitikStatusLokasi = {
  lokasi: string;
  provinsi: string;
  diadopsi: number;
  tersedia: number;
  lainnya: number;
};

const angka = (v: unknown) => Number(v ?? 0).toLocaleString("id-ID");

export default function StatusPohonChart({ data }: { data: TitikStatusLokasi[] }) {
  const [provinsi, setProvinsi] = useState("semua");

  const provinsiList = useMemo(() => [...new Set(data.map((d) => d.provinsi))].sort(), [data]);

  const tersaring = useMemo(
    () =>
      data
        .filter((d) => provinsi === "semua" || d.provinsi === provinsi)
        .filter((d) => d.diadopsi + d.tersedia + d.lainnya > 0)
        .sort((a, b) => b.diadopsi + b.tersedia + b.lainnya - (a.diadopsi + a.tersedia + a.lainnya)),
    [data, provinsi],
  );

  const donat = SERI.map((s) => ({
    name: s.label,
    warna: s.warna,
    total: tersaring.reduce((n, d) => n + d[s.key], 0),
  })).filter((s) => s.total > 0);
  const donatTotal = donat.reduce((n, s) => n + s.total, 0);

  if (data.length === 0) return null;

  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-3">
      <div
        className="rounded-2xl border border-emerald-100 pa-card p-5 shadow-sm dark:border-night-700"
        data-testid="chart-status-donat"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold pa-hgrad">Komposisi Status</h3>
          <select
            value={provinsi}
            onChange={(e) => setProvinsi(e.target.value)}
            aria-label="Filter provinsi grafik"
            className="rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs text-zinc-900 outline-none focus:border-emerald-500 dark:border-night-700 dark:bg-night-950 dark:text-zinc-100"
          >
            <option value="semua">Semua provinsi</option>
            {provinsiList.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>
        <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
          {donatTotal.toLocaleString("id-ID")} pohon
        </p>
        <div className="mt-2 h-64">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={donat}
                dataKey="total"
                nameKey="name"
                innerRadius="52%"
                outerRadius="78%"
                paddingAngle={2}
                stroke="none"
              >
                {donat.map((s) => (
                  <Cell key={s.name} fill={s.warna} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={TOOLTIP_STYLE}
                formatter={(value, name) => [
                  `${angka(value)} pohon${
                    donatTotal > 0 ? ` (${((Number(value ?? 0) / donatTotal) * 100).toFixed(1)}%)` : ""
                  }`,
                  String(name),
                ]}
              />
              <Legend
                wrapperStyle={{ fontSize: 11 }}
                formatter={(value) => <span className="text-zinc-600 dark:text-zinc-300">{value}</span>}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div
        className="rounded-2xl border border-emerald-100 pa-card p-5 shadow-sm lg:col-span-2 dark:border-night-700"
        data-testid="chart-status-lokasi"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold pa-hgrad">Status Pohon per Lokasi</h3>
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-night-800 dark:text-emerald-300">
            {provinsi === "semua" ? "Semua provinsi" : provinsi}
          </span>
        </div>
        <div className="mt-4 overflow-x-auto">
          <div className="h-72" style={{ minWidth: Math.max(480, tersaring.length * 44) }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={tersaring} margin={{ top: 5, right: 10, left: 0, bottom: 40 }}>
                <CartesianGrid stroke="#94a3b8" strokeOpacity={0.15} vertical={false} />
                <XAxis
                  dataKey="lokasi"
                  tick={AXIS_TICK}
                  tickLine={false}
                  axisLine={false}
                  interval={0}
                  angle={-35}
                  textAnchor="end"
                />
                <YAxis tick={AXIS_TICK} tickLine={false} axisLine={false} width={40} />
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  cursor={{ fill: "rgba(16, 185, 129, 0.08)" }}
                  formatter={(value, name) => [`${angka(value)} pohon`, String(name)]}
                />
                <Legend verticalAlign="top" wrapperStyle={{ fontSize: 11, paddingBottom: 8 }} />
                {SERI.map((s, i) => (
                  <Bar
                    key={s.key}
                    dataKey={s.key}
                    name={s.label}
                    stackId="status"
                    fill={s.warna}
                    maxBarSize={36}
                    radius={i === SERI.length - 1 ? [6, 6, 0, 0] : undefined}
                  />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
