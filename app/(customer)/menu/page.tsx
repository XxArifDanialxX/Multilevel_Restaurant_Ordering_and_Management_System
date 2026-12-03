"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useCustomer } from "@/components/customer/CustomerContext";
import { TableGate } from "@/components/customer/TableGate";
import { MenuHeader } from "@/components/customer/MenuHeader";
import { MenuHero } from "@/components/customer/MenuHero";
import { QuickPicks } from "@/components/customer/QuickPicks";
import { MenuNav } from "@/components/customer/MenuNav";
import { MenuItemCard } from "@/components/customer/MenuItemCard";
import { MenuFooter } from "@/components/customer/MenuFooter";
import { CartDock } from "@/components/customer/CartDock";
import { CartDrawer } from "@/components/customer/CartDrawer";
import { Toast } from "@/components/customer/Toast";
import { Spinner } from "@/components/shared/Spinner";
import { ErrorState } from "@/components/shared/ErrorState";
import { IconX } from "@/components/ui/icons";
import { mainTabFor, subLabel } from "@/lib/menu-taxonomy";
import { useMenu } from "@/lib/hooks/use-menu";

export default function MenuPage() {
  const router = useRouter();
  const {
    hydrated,
    dining,
    setDining,
    clearDining,
    lines,
    itemCount,
    clearCart,
    syncCart,
    setCartOpen,
  } = useCustomer();
  const { data, error, isLoading, mutate } = useMenu((menu) => syncCart(menu.menuItems));

  const [mainSlug, setMainSlug] = useState<string>("food");
  const [subId, setSubId] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [checkoutPending, setCheckoutPending] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  // Plain-visit gate: /menu?gate=1 wipes any stored choice so the table
  // selector shows. The param is stripped immediately (no loop).
  useEffect(() => {
    if (!hydrated) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("gate") !== "1") return;
    clearDining();
    params.delete("gate");
    router.replace(params.size > 0 ? `/menu?${params.toString()}` : "/menu");
  }, [hydrated, clearDining, router]);

  // A scanned table QR takes precedence over a previous local table choice.
  useEffect(() => {
    if (!hydrated || !data) return;
    const tableParam = new URLSearchParams(window.location.search).get("table");
    if (!tableParam) return;
    const n = Number(tableParam);
    const match = data.tables.find((t) => t.tableNumber === n);
    if (match) {
      if (dining?.type !== "table" || dining.tableId !== match.id) {
        setDining({ type: "table", tableId: match.id, tableNumber: match.tableNumber });
      }
      router.replace("/menu");
    }
  }, [hydrated, dining, data, setDining, router]);

  // Instant gate (no one-frame menu flash while the effect strips the param)
  const forceGate =
    hydrated &&
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("gate") === "1";
  const hasQrTable =
    hydrated &&
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).has("table");

  const main = mainTabFor(mainSlug);
  const category = data?.categories.find((c) => c.slug === mainSlug);

  /** Items in the active main category (search + sub applied) — flat design list. */
  const visible = useMemo(() => {
    if (!data || !category) return [];
    const q = query.trim().toLocaleLowerCase("ms");
    return data.menuItems.filter((i) => {
      if (i.categoryId !== category.id) return false;
      if (subId !== "all" && i.subCategory !== subId) return false;
      if (q) {
        const hay = `${i.name} ${i.description ?? ""} ${i.subCategory ?? ""}`.toLocaleLowerCase(
          "ms",
        );
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [data, category, subId, query]);

  const listTitle = query.trim()
    ? "Hasil carian"
    : subId === "all"
      ? `Semua ${main.label.toLocaleLowerCase("ms")}`
      : subLabel(main, subId).label;

  async function checkout(note: string) {
    if (!dining || itemCount === 0 || checkoutPending) return;
    setCheckoutPending(true);
    setCheckoutError(null);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          isTakeaway: dining.type === "takeaway",
          tableId: dining.type === "table" ? dining.tableId : undefined,
          note: note || undefined,
          items: lines.map((l) => ({
            menuItemId: l.menuItemId,
            quantity: l.quantity,
          })),
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        if (res.status === 422 && Array.isArray(body.problems) && body.problems.some((problem: unknown) => typeof problem === "string" && problem.includes("unavailable"))) {
          setCheckoutError("Ada hidangan yang sudah habis stok. Sila semak menu dan kemas kini pesanan.");
          await mutate();
          return;
        }
        throw new Error(body.error ?? `order_failed_${res.status}`);
      }
      const created = (await res.json()) as { order: { id: number } };
      clearCart();
      setCartOpen(false);
      router.push(`/order/${created.order.id}`);
    } catch {
      setCheckoutError("Gagal menghantar pesanan. Sila cuba lagi.");
    } finally {
      setCheckoutPending(false);
    }
  }

  if (!hydrated) {
    return <Spinner label="Memuatkan menu…" />;
  }

  if (forceGate || (!dining && !hasQrTable)) {
    return <TableGate />;
  }

  if (isLoading && !data) {
    return <Spinner label="Memuatkan menu…" />;
  }

  if (error || !data) {
    return <ErrorState message="Gagal memuatkan menu." onRetry={() => mutate()} />;
  }

  if (!dining) {
    return <TableGate />;
  }

  return (
    <div className="min-h-dvh pb-[155px]">
      <MenuHeader />
      <MenuHero />
      <QuickPicks />

      <section id="senarai-menu" className="pt-[19px]">
        {/* Toolbar */}
        <div className="px-[17px] pb-[13px]">
          <div className="mb-3 flex items-end justify-between gap-2.5">
            <div>
              <h2 className="text-2xl leading-[1.2] tracking-[-0.07em] text-text">
                Menu kami
              </h2>
              <p className="mt-1 text-[11px] text-text-muted">
                Pilih hidangan untuk meja anda.
              </p>
            </div>
            <span className="whitespace-nowrap rounded-[30px] bg-[#f1eadd] px-[9px] py-1.5 text-[11px] font-extrabold text-[#806e51]">
              {data.menuItems.length} pilihan
            </span>
          </div>

          {/* Search */}
          <div className="relative">
            <svg
              className="pointer-events-none absolute left-[15px] top-1/2 h-5 w-5 -translate-y-1/2 text-[#a29a8c]"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m16 16 5 5" />
            </svg>
            <label className="sr-only" htmlFor="carian">
              Cari nama makanan atau minuman
            </label>
            <input
              id="carian"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari tomyam, ayam, air..."
              autoComplete="off"
              className="min-h-[49px] w-full rounded-[15px] border border-[#e5ddce] bg-surface py-0 pl-[46px] pr-[45px] text-base text-text outline-none placeholder:text-[#aba394] focus:border-green focus:shadow-[0_0_0_3px_rgba(49,93,65,0.1)]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Padam carian"
                className="absolute right-1.5 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-xl text-text-muted transition hover:text-text focus-visible-ring"
              >
                <IconX size={18} strokeWidth={2.25} />
              </button>
            )}
          </div>
        </div>

        <MenuNav
          activeMain={mainSlug}
          activeSub={subId}
          onSelectMain={(slug) => {
            setMainSlug(slug);
            setSubId("all");
          }}
          onSelectSub={setSubId}
        />

        {/* List heading */}
        <div className="flex items-center justify-between gap-2.5 px-[18px] pb-[11px] pt-5">
          <h3 className="text-[17px] tracking-[-0.04em] text-text">
            {listTitle}
          </h3>
          <span className="text-[11px] text-[#7e766a]">
            {visible.length} hidangan
          </span>
        </div>

        {/* Flat single-column list (design) */}
        {visible.length === 0 ? (
          <div className="mx-[18px] rounded-[20px] border border-dashed border-[#d6cab9] bg-surface px-[18px] py-9 text-center">
            <div className="text-[35px]" aria-hidden="true">
              🍽️
            </div>
            <h3 className="mt-1.5 text-lg tracking-[-0.04em] text-text">
              Tiada hidangan ditemui
            </h3>
            <p className="mt-1 text-xs text-text-muted">
              Cuba carian lain atau pilih kategori berbeza.
            </p>
            <button
              type="button"
              onClick={() => {
                setSubId("all");
                setQuery("");
              }}
              className="mt-5 min-h-[44px] rounded-full bg-green px-5 py-3 text-xs font-extrabold text-on-green transition hover:bg-green-strong focus-visible-ring"
            >
              Lihat semua {main.label.toLocaleLowerCase("ms")}
            </button>
          </div>
        ) : (
          <div className="grid gap-2.5 px-3">
            {visible.map((item, i) => (
              <div
                key={item.id}
                className="animate-rise"
                style={{ animationDelay: `${Math.min(i, 8) * 45}ms` }}
              >
                <MenuItemCard item={item} />
              </div>
            ))}
          </div>
        )}
      </section>

      <MenuFooter />

      <CartDock />
      <CartDrawer
        onCheckout={checkout}
        checkoutPending={checkoutPending}
        checkoutError={checkoutError}
      />
      <Toast />
    </div>
  );
}
