"use client";

import { useCustomer } from "./CustomerContext";
import { MenuImage } from "./MenuImage";
import { IconMinus, IconPlus } from "@/components/ui/icons";
import { cn, formatRM } from "@/lib/utils";
import type { MenuCategoryItem } from "@/lib/hooks/use-menu";

/**
 * Horizontal list card from the design: 112px photo left, info right,
 * red price, red square "+" → cream stepper. Touch targets ≥44px.
 */
export function MenuItemCard({
  item,
}: {
  item: MenuCategoryItem;
}) {
  const { quantityOf, addItem, setQuantity, removeItem, showToast } =
    useCustomer();
  const qty = quantityOf(item.id);

  function add() {
    addItem({
      menuItemId: item.id,
      name: item.name,
      priceCents: item.priceCents,
      imageUrl: item.imageUrl,
    });
    showToast(`${item.name} ditambah`);
  }

  return (
    <article
      className={cn(
        "grid min-h-[142px] grid-cols-[112px_minmax(0,1fr)] gap-3 rounded-[20px] border p-3 transition-shadow",
        qty > 0
          ? "border-primary/40 bg-chip-brand-bg/40 shadow-card"
          : "border-[#eee7da] bg-surface shadow-[0_3px_12px_rgba(82,58,22,0.03)]",
        "max-[375px]:grid-cols-[99px_minmax(0,1fr)] max-[375px]:gap-2.5 max-[375px]:p-2.5",
      )}
    >
      <div className="h-[118px] overflow-hidden rounded-[14px] bg-muted max-[375px]:h-[110px]">
        <MenuImage
          src={item.imageUrl}
          alt={item.name}
          className="h-full w-full"
          sizes="112px"
        />
      </div>

      <div className="flex min-w-0 flex-col">
        <h3 className="mb-1 mt-px text-[13px] font-extrabold leading-[1.35] tracking-[-0.02em] text-text max-[375px]:text-xs">
          {item.name}
        </h3>
        <p className="line-clamp-2 text-[10px] leading-[1.5] text-[#81786b] max-[375px]:text-[9.5px]">
          {item.description}
        </p>
        <div className="mt-auto flex items-center justify-between gap-1.5 pt-2.5">
          <span className="whitespace-nowrap text-sm font-extrabold tracking-[-0.03em] text-primary-strong tabular-nums max-[375px]:text-xs">
            {formatRM(item.priceCents)}
          </span>

          {qty === 0 ? (
            <button
              type="button"
              onClick={add}
              aria-label={`Tambah ${item.name}`}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-primary text-white transition hover:bg-primary-strong active:scale-95 focus-visible-ring"
            >
              <IconPlus size={20} strokeWidth={2.4} />
            </button>
          ) : (
            <div className="flex shrink-0 items-center gap-[3px] rounded-[13px] border border-[#f2dfc9] bg-[#fcf2e7] p-[2px]">
              <button
                type="button"
                onClick={() =>
                  qty === 1 ? removeItem(item.id) : setQuantity(item.id, qty - 1)
                }
                aria-label={`Kurangkan ${item.name}`}
                className="flex h-11 w-11 items-center justify-center rounded-[10px] bg-surface text-primary transition hover:bg-brand-50 focus-visible-ring"
              >
                <IconMinus size={18} strokeWidth={2.5} />
              </button>
              <b className="min-w-[17px] text-center text-xs font-extrabold text-text tabular-nums">
                {qty}
              </b>
              <button
                type="button"
                onClick={() => setQuantity(item.id, qty + 1)}
                aria-label={`Tambah ${item.name}`}
                className="flex h-11 w-11 items-center justify-center rounded-[10px] bg-surface text-primary transition hover:bg-brand-50 focus-visible-ring"
              >
                <IconPlus size={18} strokeWidth={2.5} />
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
