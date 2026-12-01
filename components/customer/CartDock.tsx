"use client";

import { useCustomer } from "./CustomerContext";
import { formatRM } from "@/lib/utils";

/**
 * Fixed red cart dock from the design — always visible;
 * opens the bottom sheet (empty state when no items).
 */
export function CartDock() {
  const { itemCount, totalCents, setCartOpen } = useCustomer();

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-40 px-3.5 pt-3"
      style={{
        background: "linear-gradient(0deg, var(--background) 70%, transparent)",
        paddingBottom: "calc(12px + env(safe-area-inset-bottom, 0px))",
      }}
    >
      <div className="mx-auto max-w-[492px]">
        <button
          type="button"
          onClick={() => setCartOpen(true)}
          aria-label="Lihat pesanan"
          className="flex min-h-[63px] w-full items-center justify-between gap-3 rounded-[18px] bg-primary px-[17px] py-2.5 text-left text-white shadow-glow transition hover:bg-primary-strong active:scale-[0.99] focus-visible-ring"
        >
          <span className="flex min-w-0 items-center gap-[11px]">
            <span
              key={itemCount}
              className="grid h-[34px] w-[34px] shrink-0 animate-bump place-items-center rounded-[11px] bg-white/25 text-sm font-extrabold"
            >
              {itemCount}
            </span>
            <span className="min-w-0 leading-tight">
              <strong className="block text-[13px] font-extrabold">
                Lihat pesanan
              </strong>
              <small className="block truncate text-[10px] text-[#ffe2db]">
                {itemCount > 0
                  ? `${itemCount} hidangan dipilih`
                  : "Belum ada hidangan dipilih"}
              </small>
            </span>
          </span>
          <span className="shrink-0 whitespace-nowrap text-base font-extrabold tracking-[-0.04em] tabular-nums">
            {formatRM(totalCents)} →
          </span>
        </button>
      </div>
    </div>
  );
}
