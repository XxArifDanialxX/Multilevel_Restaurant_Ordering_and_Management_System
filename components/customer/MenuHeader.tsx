"use client";

import { useCustomer } from "./CustomerContext";
import { BrandLogo } from "@/components/shared/BrandLogo";

/**
 * Design topbar: static bar (scrolls away), restaurant logo,
 * green brand sub, green-tinted table chip. Cart lives in the dock.
 */
export function MenuHeader({
  orderDining,
  selection = false,
}: {
  orderDining?: { isTakeaway: boolean; tableNumber: number | null };
  selection?: boolean;
}) {
  const { dining } = useCustomer();
  const isTable = orderDining ? !orderDining.isTakeaway : dining?.type === "table";
  const tableNumber = orderDining
    ? orderDining.tableNumber
    : dining?.type === "table" ? dining.tableNumber : null;

  return (
    <header className="border-b border-border bg-[#fffdf9]">
      <div className="flex items-center justify-between gap-3 px-[18px] pb-3.5 pt-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <BrandLogo decorative priority className="h-12 w-12" />
          <div className="min-w-0">
            <div className="text-[17px] font-extrabold leading-[1.11] tracking-[-0.05em] text-text">
              Dayana Tomyam
            </div>
            <div className="mt-1 text-[10px] font-extrabold tracking-[0.11em] text-green">
              &amp; WESTERN · MENU PESANAN
            </div>
          </div>
        </div>

        <div className="shrink-0 rounded-[13px] border border-[#dddfcf] bg-[#f3f7ee] px-[11px] py-2 text-center">
          <span className="block text-[9px] font-extrabold tracking-[0.1em] text-[#617b5e]">
            {selection ? "LANGKAH" : isTable ? "NOMBOR MEJA" : "PESANAN"}
          </span>
          <b className="block text-[15px] font-extrabold text-green">
            {selection ? "01 / 02" : isTable
              ? tableNumber === null ? "—" : String(tableNumber).padStart(2, "0")
              : "BUNGKUS"}
          </b>
        </div>
      </div>
    </header>
  );
}
