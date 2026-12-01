"use client";

import { useRouter } from "next/navigation";
import useSWR from "swr";
import { useCustomer, type DiningChoice } from "./CustomerContext";
import { fetcher, type ActiveTable } from "@/lib/hooks/use-menu";
import { Spinner } from "@/components/shared/Spinner";
import { IconTakeaway } from "@/components/ui/icons";
import { MenuHeader } from "./MenuHeader";
import { MenuHero } from "./MenuHero";

export function TableGate({ continueToMenu = false }: { continueToMenu?: boolean }) {
  const router = useRouter();
  const { setDining } = useCustomer();
  const { data, error, isLoading, mutate } = useSWR<{ tables: ActiveTable[] }>("/api/tables", fetcher, {
    revalidateOnFocus: true,
    refreshInterval: 15_000,
  });

  function choose(choice: DiningChoice) {
    setDining(choice);
    if (continueToMenu) router.push("/menu");
  }

  return (
    <div className="pb-7">
      <MenuHeader selection />

      <MenuHero selection />

      <section aria-labelledby="table-heading" className="px-[17px] pt-7">
        <div className="mb-4 flex items-end justify-between gap-3">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-[0.13em] text-primary">MAKAN DI SINI</p>
            <h2 id="table-heading" className="mt-1 text-2xl leading-[1.2] tracking-[-0.07em] text-text">Pilih nombor meja</h2>
            <p className="mt-1 text-xs text-text-muted md:text-sm">Ketuk nombor yang tertera di meja anda.</p>
          </div>
          <span className="shrink-0 rounded-full bg-[#f1eadd] px-2.5 py-1.5 text-[11px] font-extrabold text-[#806e51]">{data ? `${data.tables.length} meja` : "Meja"}</span>
        </div>

        {isLoading ? (
          <Spinner label="Memuatkan meja…" />
        ) : error || !data ? (
          <div role="alert" className="rounded-[15px] border border-border bg-surface p-5 text-center">
            <p className="text-sm text-text">Nombor meja gagal dimuatkan.</p>
            <button type="button" onClick={() => void mutate()} className="mt-3 min-h-11 rounded-xl bg-green px-5 py-2.5 text-sm font-bold text-white focus-visible-ring">Cuba lagi</button>
          </div>
        ) : data.tables.length ? (
          <div className="grid grid-cols-4 gap-2.5 min-[440px]:grid-cols-5">
            {data.tables.map((table) => (
              <button
                key={table.id}
                type="button"
                onClick={() => choose({ type: "table", tableId: table.id, tableNumber: table.tableNumber })}
                aria-label={`Pilih meja ${table.tableNumber}`}
                className="flex min-h-[64px] touch-manipulation items-center justify-center rounded-[15px] border border-border bg-surface font-display text-xl font-extrabold tabular-nums text-text shadow-[0_4px_14px_rgba(66,36,10,0.04)] transition-[border-color,background-color,transform] duration-150 hover:-translate-y-0.5 hover:border-primary hover:bg-[#fff4ef] active:translate-y-0 focus-visible-ring"
              >
                {String(table.tableNumber).padStart(2, "0")}
              </button>
            ))}
          </div>
        ) : (
          <p className="rounded-[15px] border border-dashed border-border bg-surface p-5 text-sm text-text-muted">Tiada meja tersedia. Anda masih boleh memilih pesanan bungkus.</p>
        )}
      </section>

      <section aria-labelledby="takeaway-heading" className="px-[17px] pt-6">
        <div className="mb-3 flex items-center gap-3 text-[11px] font-extrabold uppercase tracking-[0.12em] text-text-muted">
          <span className="h-px flex-1 bg-border" />ATAU<span className="h-px flex-1 bg-border" />
        </div>
        <button
          type="button"
          onClick={() => choose({ type: "takeaway" })}
          className="flex min-h-[78px] w-full touch-manipulation items-center gap-3 rounded-[18px] border border-[#d5e4d3] bg-green-light px-4 py-3 text-left transition-[border-color,background-color] hover:border-green hover:bg-[#dcebd9] focus-visible-ring"
        >
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[13px] bg-surface text-green"><IconTakeaway size={23} /></span>
          <span className="min-w-0 flex-1">
            <strong id="takeaway-heading" className="block text-sm font-extrabold text-green md:text-base">Pesanan bungkus</strong>
            <span className="mt-0.5 block text-xs text-text-muted">Ambil makanan anda di kaunter.</span>
          </span>
          <span aria-hidden="true" className="text-xl font-bold text-green">→</span>
        </button>
      </section>

      <p className="px-[17px] pt-7 text-center text-[11px] text-text-muted">Dayana Tomyam &amp; Western · Selamat menjamu selera</p>
    </div>
  );
}
