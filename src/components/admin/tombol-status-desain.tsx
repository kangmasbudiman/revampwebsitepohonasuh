"use client";

import { useFormStatus } from "react-dom";
import { Check, Loader2, X } from "lucide-react";
import { statusDesainSertifikat } from "@/lib/actions/admin-mitra-sertifikat";

// Tombol Setujui/Tolak desain sertifikat mitra — hanya aksi yang relevan
// dengan status saat ini, dan terkunci selama diproses (cegah klik ganda).
export default function TombolStatusDesain({ id, status }: { id: number; status: string }) {
  return (
    <div className="mt-4 flex flex-wrap gap-2">
      {status !== "approved" && (
        <form action={statusDesainSertifikat}>
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="status" value="approved" />
          <Tombol jenis="setujui" />
        </form>
      )}
      {status !== "rejected" && (
        <form
          action={statusDesainSertifikat}
          onSubmit={(e) => {
            if (!window.confirm("Tolak desain sertifikat ini? Mitra perlu menyimpan ulang desainnya.")) {
              e.preventDefault();
            }
          }}
        >
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="status" value="rejected" />
          <Tombol jenis="tolak" />
        </form>
      )}
    </div>
  );
}

function Tombol({ jenis }: { jenis: "setujui" | "tolak" }) {
  const { pending } = useFormStatus();
  const setujui = jenis === "setujui";
  return (
    <button
      type="submit"
      disabled={pending}
      className={
        setujui
          ? "inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
          : "inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60"
      }
    >
      {pending ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : setujui ? (
        <Check className="h-3.5 w-3.5" />
      ) : (
        <X className="h-3.5 w-3.5" />
      )}
      {pending ? "Memproses…" : setujui ? "Setujui" : "Tolak"}
    </button>
  );
}
