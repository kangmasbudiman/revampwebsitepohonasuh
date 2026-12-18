export const STATUS_PENGAJUAN: Record<string, { label: string; cls: string }> = {
  menunggu: { label: "Menunggu persetujuan", cls: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300" },
  disetujui: { label: "Disetujui & dihapus", cls: "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300" },
  ditolak: { label: "Ditolak", cls: "bg-zinc-100 text-zinc-700 dark:bg-night-800 dark:text-zinc-300" },
  dibatalkan: { label: "Dibatalkan pengaju", cls: "bg-zinc-100 text-zinc-500 dark:bg-night-800 dark:text-zinc-400" },
};
