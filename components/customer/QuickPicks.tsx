"use client";

import Image from "next/image";
import { useCustomer } from "./CustomerContext";
import { useMenu } from "@/lib/hooks/use-menu";
import { formatRM } from "@/lib/utils";

const QUICK_PICKS = ["Ayam Paprik", "Ayam Goreng Kunyit"];

/**
 * "Pilihan istimewa" horizontal quick-add strip (design):
 * photo + name + "RM x · Tambah +" — resolves items by name from the menu.
 */
export function QuickPicks() {
  const { data } = useMenu();
  const { addItem, showToast } = useCustomer();

  const items = QUICK_PICKS.map((name) =>
    data?.menuItems.find((i) => i.name === name),
  ).filter((i): i is NonNullable<typeof i> => Boolean(i));

  if (items.length === 0) return null;

  return (
    <section aria-label="Pilihan istimewa" className="pt-[21px]">
      <div className="flex items-center justify-between px-[18px]">
        <h2 className="text-lg tracking-[-0.04em]">Pilihan istimewa</h2>
        <span className="text-[10px] font-extrabold text-green">
          SEDAP &amp; MENYELERAKAN
        </span>
      </div>

      <div className="flex gap-2 overflow-x-auto px-[17px] pb-[5px] pt-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              addItem({
                menuItemId: item.id,
                name: item.name,
                priceCents: item.priceCents,
                imageUrl: item.imageUrl,
              });
              showToast(`${item.name} ditambah`);
            }}
            className="flex w-[210px] shrink-0 items-center gap-2.5 rounded-[18px] border border-border bg-surface p-[9px] text-left shadow-[0_5px_14px_rgba(140,104,66,0.04)] transition hover:border-primary/40 focus-visible-ring"
          >
            <span className="relative h-[67px] w-[67px] shrink-0 overflow-hidden rounded-[13px] bg-muted">
              <Image
                src={item.imageUrl ?? "/menu/paprik.webp"}
                alt={item.name}
                fill
                sizes="67px"
                className="object-cover"
              />
            </span>
            <span className="min-w-0">
              <strong className="block text-xs leading-[1.3] text-text">
                {item.name}
              </strong>
              <small className="mt-1 block text-[11px] font-extrabold text-primary">
                {formatRM(item.priceCents)} · Tambah +
              </small>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
