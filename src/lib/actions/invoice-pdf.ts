"use server";

import {
  adoptionStatus,
  apiGet,
  mapAdopsiPohon,
  mapBank,
  mapConfirmation,
  type ApiBank,
} from "@/lib/api";
import { requireAdminLevel } from "@/lib/guard";
import { metodeBayar } from "@/lib/format";
import { dict } from "@/dictionaries/id";
import type { OrderPdfArgs } from "@/components/order-pdf-button";

type Detail = {
  data?: {
    confirmation: Record<string, unknown>;
    mitra_nama: string | null;
    adopsi: Record<string, unknown>[];
  } | null;
};

// Data PDF invoice/receipt untuk admin — format sama persis dengan tombol
// unduh di dashboard donor (OrderPdfButton). Lunas → receipt; menunggu →
// invoice (rekening + batas bayar bila belum ada bukti); batal → ditolak.
export async function dataPdfInvoiceAdmin(
  invoice: string,
): Promise<{ ok: true; args: OrderPdfArgs } | { ok: false; pesan: string }> {
  await requireAdminLevel();
  const kode = String(invoice ?? "").trim().replace(/^#/, "");
  if (!kode) return { ok: false, pesan: "Invoice tidak valid." };

  let res: Detail;
  try {
    res = await apiGet<Detail>(`admininvoicedetail?invoice=${encodeURIComponent(kode)}`, {
      "X-Admin-Key": process.env.ADMIN_API_KEY ?? "",
    });
  } catch {
    return { ok: false, pesan: "Gagal memuat data invoice." };
  }
  const data = res.data;
  if (!data) return { ok: false, pesan: "Invoice tidak ditemukan." };

  const conf = mapConfirmation(data.confirmation);
  const status = adoptionStatus(conf.confirmation, !!conf.fotoUrl);
  if (status === "CANCELLED") return { ok: false, pesan: "Invoice ini sudah dibatalkan." };

  const trees = data.adopsi.map((r) => mapAdopsiPohon({ ...r, invoice: conf.invoice }));
  const name = data.mitra_nama ?? String(data.confirmation.name ?? "-");
  const d = dict.dashboard;

  if (status === "ACTIVE") {
    return {
      ok: true,
      args: {
        mode: "receipt",
        conf,
        trees,
        name,
        t: d.receipt,
        methodValue: metodeBayar(conf.methode, false),
      },
    };
  }

  let banks: ApiBank[] = [];
  try {
    banks = (await apiGet<Record<string, unknown>[]>("getrekening")).map(mapBank);
  } catch {
    // PDF tetap dibuat tanpa blok rekening
  }
  let dueValue: string | undefined;
  if (status === "PENDING_PAYMENT" && conf.methode !== "Admin" && conf.createdAt) {
    const t = new Date(conf.createdAt).getTime() + 24 * 60 * 60 * 1000;
    dueValue = new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Asia/Jakarta",
    }).format(new Date(t));
  }
  return { ok: true, args: { mode: "invoice", conf, trees, name, t: d.invoice, banks, dueValue } };
}
