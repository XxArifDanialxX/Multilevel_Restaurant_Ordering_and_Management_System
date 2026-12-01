"use client";

import { useEffect, useRef, useState } from "react";
import { MAIN_TABS } from "@/lib/menu-taxonomy";
import { cn } from "@/lib/utils";

/**
 * Keep the selected category and its subcategories visually connected,
 * including when the category row scrolls horizontally.
 */
export function MenuNav({
  activeMain,
  activeSub,
  onSelectMain,
  onSelectSub,
}: {
  activeMain: string;
  activeSub: string;
  onSelectMain: (slug: string) => void;
  onSelectSub: (sub: string) => void;
}) {
  const main = MAIN_TABS.find((t) => t.slug === activeMain) ?? MAIN_TABS[0];
  const mainRowRef = useRef<HTMLDivElement>(null);
  const selectedMainRef = useRef<HTMLButtonElement>(null);
  const subRowRef = useRef<HTMLDivElement>(null);
  const [subScroll, setSubScroll] = useState({ left: false, right: false });

  useEffect(() => {
    const row = mainRowRef.current;
    const selected = selectedMainRef.current;
    if (!row || !selected) return;

    const rowBounds = row.getBoundingClientRect();
    const selectedBounds = selected.getBoundingClientRect();
    const left =
      row.scrollLeft +
      selectedBounds.left -
      rowBounds.left -
      (row.clientWidth - selectedBounds.width) / 2;

    row.scrollTo({
      left,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
  }, [activeMain]);

  useEffect(() => {
    const row = subRowRef.current;
    if (!row) return;

    row.scrollLeft = 0;
    const update = () =>
      setSubScroll({
        left: row.scrollLeft > 1,
        right: row.scrollLeft + row.clientWidth < row.scrollWidth - 1,
      });
    const observer = new ResizeObserver(update);
    observer.observe(row);
    row.addEventListener("scroll", update, { passive: true });
    update();

    return () => {
      observer.disconnect();
      row.removeEventListener("scroll", update);
    };
  }, [activeMain]);

  function scrollSubRow(direction: -1 | 1) {
    const row = subRowRef.current;
    if (!row) return;
    row.scrollBy({
      left: direction * Math.round(row.clientWidth * 0.75),
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
  }

  return (
    <nav
      id="menu-nav"
      aria-label="Kategori menu"
      className="sticky top-0 z-30 border-y border-[#f0e9dc] bg-background/95 py-3 backdrop-blur-[16px]"
    >
      {/* Level 1 — categories */}
      <div
        ref={mainRowRef}
        role="tablist"
        aria-label="Kategori utama"
        className="flex gap-2 overflow-x-auto px-[17px] pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {MAIN_TABS.map((t) => {
          const active = t.slug === activeMain;
          return (
            <button
              key={t.slug}
              ref={active ? selectedMainRef : undefined}
              id={`menu-main-${t.slug}`}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls="menu-subcategories"
              onClick={() => onSelectMain(t.slug)}
              className={cn(
                "relative flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full border px-[17px] text-xs font-extrabold transition-colors duration-200 focus-visible-ring",
                active
                  ? "border-primary bg-primary text-white"
                  : "border-[#e8dece] bg-surface text-[#685e4e]",
              )}
            >
              <span aria-hidden="true">{t.emoji}</span>
              {t.label}
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute left-1/2 top-full -translate-x-1/2 border-x-[8px] border-t-[8px] border-x-transparent border-t-primary"
                />
              )}
            </button>
          );
        })}
      </div>

      <div
        id="menu-subcategories"
        role="tabpanel"
        aria-labelledby={`menu-main-${main.slug}`}
        className="mx-3 rounded-lg border border-border bg-surface px-1 py-2.5 shadow-card"
      >
        <div className="flex items-center justify-between gap-2 pl-2.5 pr-1">
          <p className="text-[11px] font-bold text-text-muted">
            Pilihan {main.label}
          </p>
          <div className="flex shrink-0 gap-0.5">
            {([-1, 1] as const).map((direction) => (
              <button
                key={direction}
                type="button"
                onClick={() => scrollSubRow(direction)}
                disabled={direction === -1 ? !subScroll.left : !subScroll.right}
                aria-label={
                  direction === -1
                    ? "Skrol subkategori ke kiri"
                    : "Skrol subkategori ke kanan"
                }
                className="grid h-11 w-11 place-items-center rounded-md text-text-muted transition-colors hover:bg-muted focus-visible-ring disabled:cursor-default disabled:opacity-30"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-4 w-4"
                  aria-hidden="true"
                >
                  <path d={direction === -1 ? "m14 18-6-6 6-6" : "m10 18 6-6-6-6"} />
                </svg>
              </button>
            ))}
          </div>
        </div>
        <div
          ref={subRowRef}
          role="tablist"
          aria-label={`Sub-kategori ${main.label}`}
          className="flex min-w-0 max-w-full flex-nowrap gap-1.5 overflow-x-auto overscroll-x-contain px-2.5 pb-0.5 touch-pan-x [scrollbar-width:none] [-webkit-overflow-scrolling:touch] [&::-webkit-scrollbar]:hidden"
        >
          {main.subs.map((s) => {
            const active = s.id === activeSub;
            return (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectSub(s.id)}
                className={cn(
                  "flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border px-3 py-2 text-xs font-bold transition-colors duration-200 focus-visible-ring",
                  active
                    ? "border-primary bg-chip-brand-bg text-chip-brand-fg"
                    : "border-[#e8dece] bg-muted text-text-muted hover:bg-chip-neutral-bg",
                )}
              >
                <span aria-hidden="true">{s.emoji}</span>
                {s.label}
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
