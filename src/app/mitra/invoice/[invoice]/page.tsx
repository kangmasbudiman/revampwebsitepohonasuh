import Link from "next/link";
import { requireUser } from "@/lib/guard";
import { apiGet, apiPost, mapAdopsiPohons, type ApiAdopsiPohon } from "@/lib/api";
import { tanggal } from "@/lib/format";
import { ArrowLeft } from "lucide-react";
import InvoiceDokumen, { type Rekening } from "@/components/mitra/invoice-dokumen";

export const metadata = { title: "Invoice Adopsi" };


// Rekening & email resmi dari Pengaturan (getrekening / getkontak) — sama
// dengan halaman bayar mitra. Nama bank diambil dari ikon (mis. bni.png),
// karena kolom nama_bank berisi nama rekening ("Pohon Asuh KKI Warsi").
async function ambilRekeningKontak(): Promise<{ rekening: Rekening[]; email: string }> {
  const [rek, kontak] = await Promise.all([
    apiGet<Record<string, unknown>[]>("getrekening").catch(() => []),
    apiGet<Record<string, unknown>>("getkontak").catch(() => ({}) as Record<string, unknown>),
  ]);
  const rekening = (Array.isArray(rek) ? rek : [])
    .map((r) => {
      const ikon = String(r.icon ?? "").match(/\/([a-z]+)\.(png|jpe?g|svg|webp)$/i)?.[1];
      return {
        bank: ikon ? `Bank ${ikon.toUpperCase()}` : String(r.nama_bank ?? ""),
        noRek: String(r.no_rek ?? "").trim(),
        atasNama: String(r.atas_nama ?? "").trim(),
      };
    })
    .filter((r) => r.noRek);
  return { rekening, email: String(kontak.email ?? "").trim() || "pohonasuh@warsi.or.id" };
}

type Invoice = {
  id: number;
  invoice: string;
  tgl: string;
  jml_pohon: number;
  price: number;
  status: string;
  paid?: boolean;
  expired?: boolean;
  created_at?: string | null;
};

export default async function MitraInvoicePage(props: PageProps<"/mitra/invoice/[invoice]">) {
  const { invoice } = await props.params;
  const session = await requireUser();

  let mitraId: number | null = null;
  let mitraName = "";
  let conf: Invoice | null = null;
  let trees: ApiAdopsiPohon[] = [];
  try {
    const info = await apiPost<{ value?: number; mitra?: { id: number; nama: string } }>("mitramyinfo", { idmember: session.userId });
    if (Number(info.value) === 200) {
      mitraId = Number(info.mitra?.id);
      mitraName = String(info.mitra?.nama);
    }
    if (!mitraId) {
      const { redirect } = await import("next/navigation");
      redirect("/dashboard");
    }

    const slug = invoice.trim().replace(/^#/, "").toUpperCase();
    const res = await apiPost<{ value?: string; data?: Invoice[] }>("mitramyinvoice", { idmember: session.userId });
    const list = Array.isArray(res?.data) ? res.data : [];
    conf =
      list.find((c) => c.invoice.replace(/^#/, "").toUpperCase() === slug) ??
      (/^\d+$/.test(slug) ? (list.find((c) => String(c.id) === slug) ?? null) : null);

    if (conf) {
      const adopts = (await apiPost<Record<string, unknown>[]>("mitramyadopsi", { idmember: session.userId })) ?? [];
      trees = mapAdopsiPohons(adopts).filter((t) => t.invoice === conf!.invoice);
    }
  } catch {
    conf = null;
  }
  if (!conf) {
    return (
      <main className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
        <Link href="/mitra/tagihan" className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-800 hover:underline">
          <ArrowLeft className="h-4 w-4" aria-hidden /> Kembali ke Tagihan Saya
        </Link>
        <div className="mt-6 rounded-2xl border border-red-100 bg-red-50/60 p-8 text-center dark:border-red-900/60 dark:bg-red-950/30">
          <p className="text-lg font-bold text-red-800 dark:text-red-200">Invoice tidak ditemukan</p>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            Invoice <span className="font-mono font-semibold">{invoice}</span> tidak ditemukan di data tagihan Anda.
            Bila yakin ini kesalahan, hubungi admin.
          </p>
        </div>
      </main>
    );
  }

  const uniqueTrees = new Map<string, { tree: ApiAdopsiPohon; adopters: string[]; totalPrice: number }>();
  for (const t of trees) {
    const existing = uniqueTrees.get(t.idpohon);
    if (existing) { existing.adopters.push(t.nama ?? "—"); existing.totalPrice += t.price ?? 0; }
    else uniqueTrees.set(t.idpohon, { tree: t, adopters: [t.nama ?? "—"], totalPrice: t.price ?? 0 });
  }
  const grouped = [...uniqueTrees.values()];
  const { rekening, email } = await ambilRekeningKontak();

  return (
    <InvoiceDokumen
      invoice={conf.invoice}
      tanggal={tanggal(conf.tgl)}
      total={conf.price}
      mitraName={mitraName}
      jumlahPengadopsi={trees.length}
      baris={grouped.map(({ tree: t, adopters, totalPrice }) => ({ kode: t.idpohon, pengadopsi: adopters.join(", "), total: totalPrice }))}
      rekening={rekening}
      email={email}
    />
  );
}
