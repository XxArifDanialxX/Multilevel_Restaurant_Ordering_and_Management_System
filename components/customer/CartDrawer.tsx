"use client";

import { useEffect, useRef, useState } from "react";
import { useCustomer } from "./CustomerContext";
import { MenuImage } from "./MenuImage";
import { BrandLogo } from "@/components/shared/BrandLogo";
import { IconMinus, IconPlus, IconX } from "@/components/ui/icons";
import { formatRM } from "@/lib/utils";

/**
 * Cart bottom sheet from the design (replaces the side drawer):
 * handle, "Pesanan anda", image rows with steppers, nota field,
 * totals, green order submission (real POST, note included).
 * a11y: Escape closes, focus management, scroll lock.
 */
export function CartDrawer({
  onCheckout,
  checkoutPending,
  checkoutError,
}: {
  onCheckout: (note: string) => Promise<void> | void;
  checkoutPending: boolean;
  checkoutError?: string | null;
}) {
  const {
    cartOpen,
    setCartOpen,
    lines,
    setQuantity,
    removeItem,
    clearCart,
    totalCents,
    itemCount,
    dining,
    showToast,
  } = useCustomer();
  const [nota, setNota] = useState("");
  const sheetRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!cartOpen) return;

    openerRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtnRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setCartOpen(false);
        return;
      }
      if (e.key === "Tab" && sheetRef.current) {
        const focusables = sheetRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input, textarea, select, [tabindex]:not([tabindex="-1"])',
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement;
        if (e.shiftKey && active === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && active === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);

    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      openerRef.current?.focus?.();
    };
  }, [cartOpen, setCartOpen]);

  if (!cartOpen) return null;

  return (
    <>
      <div
        className="fixed inset-0 bg-[#241c16aa] animate-fade-in"
        onClick={() => setCartOpen(false)}
        aria-hidden="true"
        style={{ zIndex: 49 }}
      />

      <section
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-label="Semak pesanan"
        className="fixed bottom-0 left-1/2 z-50 flex max-h-[94dvh] w-[min(520px,100%)] -translate-x-1/2 animate-sheet-in flex-col overflow-hidden rounded-t-[26px] bg-background"
      >
        <div
          aria-hidden="true"
          className="mx-auto mt-2.5 h-[5px] w-10 rounded-lg bg-[#ded3c4]"
        />

        {/* Head */}
        <div className="flex items-center justify-between border-b border-border px-[19px] pb-[15px] pt-[11px]">
          <div>
            <h2 className="text-[21px] tracking-[-0.055em] text-text">
              Pesanan anda
            </h2>
            <p className="mt-[3px] text-[11px] text-text-muted">
              {dining?.type === "table"
                ? `Meja ${String(dining.tableNumber).padStart(2, "0")}`
                : "Bungkus"}{" "}
              · Semak sebelum meneruskan
            </p>
          </div>
          <div className="flex items-center gap-2">
            {itemCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  clearCart();
                  showToast("Pesanan dikosongkan");
                }}
                className="hidden rounded-full px-4 py-2.5 text-xs font-extrabold text-text-muted transition hover:bg-muted hover:text-primary-strong focus-visible-ring sm:block"
              >
                Kosongkan
              </button>
            )}
            <button
              ref={closeBtnRef}
              type="button"
              onClick={() => setCartOpen(false)}
              aria-label="Tutup pesanan"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-border bg-surface text-text transition hover:bg-muted focus-visible-ring"
            >
              <IconX size={18} strokeWidth={2.25} />
            </button>
          </div>
        </div>

        {/* Items */}
        <div className="min-h-[90px] flex-1 overflow-y-auto px-[17px] py-3">
          {lines.length === 0 ? (
            <div className="px-[5px] py-8 text-center text-text-muted">
              <BrandLogo decorative className="mx-auto h-16 w-16" />
              <strong className="mt-2.5 block text-[17px] text-text">
                Pesanan masih kosong
              </strong>
              <p className="mt-1 text-xs">Pilih hidangan yang anda suka dahulu.</p>
            </div>
          ) : (
            <ul>
              {lines.map((line) => (
                <li
                  key={line.menuItemId}
                  className="flex items-center gap-3 border-b border-border py-[11px]"
                >
                  <MenuImage
                    src={line.imageUrl}
                    alt=""
                    className="h-[65px] w-[65px] shrink-0 rounded-[13px]"
                    sizes="65px"
                  />
                  <div className="min-w-0 flex-1">
                    <strong className="block text-xs leading-[1.3] text-text">
                      {line.name}
                    </strong>
                    <small className="mt-1 block text-xs font-extrabold text-primary tabular-nums">
                      {formatRM(line.priceCents * line.quantity)}
                    </small>
                  </div>
                  <div className="flex shrink-0 items-center gap-[3px] rounded-[13px] border border-[#f2dfc9] bg-[#fcf2e7] p-[2px]">
                    <button
                      type="button"
                      onClick={() =>
                        line.quantity === 1
                          ? removeItem(line.menuItemId)
                          : setQuantity(line.menuItemId, line.quantity - 1)
                      }
                      aria-label={`Kurangkan ${line.name}`}
                      className="flex h-11 w-11 items-center justify-center rounded-[10px] bg-surface text-primary transition hover:bg-brand-50 focus-visible-ring"
                    >
                      <IconMinus size={17} strokeWidth={2.5} />
                    </button>
                    <b className="min-w-[24px] text-center text-xs font-extrabold text-text tabular-nums">
                      {line.quantity}
                    </b>
                    <button
                      type="button"
                      onClick={() => setQuantity(line.menuItemId, line.quantity + 1)}
                      aria-label={`Tambah ${line.name}`}
                      className="flex h-11 w-11 items-center justify-center rounded-[10px] bg-surface text-primary transition hover:bg-brand-50 focus-visible-ring"
                    >
                      <IconPlus size={17} strokeWidth={2.5} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Footer: nota + totals + submit */}
        <div className="border-t border-border bg-surface px-[17px] pt-3.5">
          <label
            htmlFor="nota"
            className="mb-[7px] block text-[11px] font-extrabold text-text"
          >
            Nota kepada restoran (jika ada)
          </label>
          <textarea
            id="nota"
            value={nota}
            onChange={(e) => setNota(e.target.value.slice(0, 300))}
            maxLength={300}
            placeholder="Contoh: Kurang pedas, tidak mahu bawang…"
            className="min-h-[58px] w-full resize-y rounded-[12px] border border-[#e6ddcf] bg-surface p-[11px] text-[13px] text-text outline-none placeholder:text-text-subtle focus:border-green focus:ring-[3px] focus:ring-green/15"
          />

          <div className="flex items-center justify-between py-[13px] font-extrabold">
            <span className="text-sm text-text-muted">Jumlah keseluruhan</span>
            <b className="text-[21px] text-primary tabular-nums">
              {formatRM(totalCents)}
            </b>
          </div>

          {checkoutError && (
            <p
              className="mb-3 rounded-lg bg-chip-danger-bg px-3 py-2 text-xs text-chip-danger-fg"
              role="alert"
            >
              {checkoutError}
            </p>
          )}

          <button
            type="button"
            onClick={() => onCheckout(nota.trim())}
            disabled={itemCount === 0 || checkoutPending}
            className="min-h-[52px] w-full rounded-[15px] bg-green text-[13px] font-extrabold text-on-green transition hover:bg-green-strong active:scale-[0.99] focus-visible-ring disabled:cursor-not-allowed disabled:opacity-40"
          >
            {checkoutPending ? "Menghantar…" : "Hantar Pesanan"}
          </button>
          <p
            className="pb-[calc(16px+env(safe-area-inset-bottom,0px))] pt-[9px] text-center text-[10px] leading-[1.5] text-[#877d6d]"
          >
            Bayaran dibuat di kaunter selepas pesanan dihantar.
          </p>
        </div>
      </section>
    </>
  );
}
