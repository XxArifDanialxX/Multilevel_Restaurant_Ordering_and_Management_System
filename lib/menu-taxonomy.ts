/**
 * Two-level menu taxonomy for the customer menu (design: app/code (3).html).
 * Main level = category slugs (from the DB), second level = sub slugs on
 * menu_items.sub_category. Labels/emoji live here — presentation only.
 */

export type MenuItem = {
  id: string;
  label: string;
  emoji: string;
};

export type MainTab = {
  slug: string; // categories.slug: food | drinks | desserts
  label: string; // Makanan / Minuman / Dessert
  emoji: string;
  subs: MenuItem[]; // first entry is always "all"
};

export const MAIN_TABS: MainTab[] = [
  {
    slug: "food",
    label: "Makanan",
    emoji: "🍛",
    subs: [
      { id: "all", label: "Semua Makanan", emoji: "🍽️" },
      { id: "tomyam", label: "Tomyam & Sup", emoji: "🍲" },
      { id: "ayam", label: "Ayam", emoji: "🍗" },
      { id: "daging", label: "Daging", emoji: "🥩" },
      { id: "siakap", label: "Ikan Siakap", emoji: "🐟" },
      { id: "sotong", label: "Sotong", emoji: "🦑" },
      { id: "udang", label: "Udang", emoji: "🦐" },
      { id: "western", label: "Masakan Barat", emoji: "🍟" },
      { id: "sayur", label: "Sayur", emoji: "🥬" },
      { id: "nasi", label: "Nasi Goreng", emoji: "🍚" },
      { id: "mee", label: "Mee & Bihun", emoji: "🍜" },
      { id: "hotplate", label: "Hotplate", emoji: "🔥" },
    ],
  },
  {
    slug: "drinks",
    label: "Minuman",
    emoji: "🥤",
    subs: [
      { id: "all", label: "Semua Minuman", emoji: "🥤" },
      { id: "sejuk", label: "Minuman Sejuk", emoji: "🧊" },
      { id: "panas", label: "Minuman Panas", emoji: "☕" },
      { id: "blended", label: "Minuman Kisar", emoji: "🥛" },
      { id: "jus", label: "Jus", emoji: "🍊" },
      { id: "lain", label: "Lain-lain", emoji: "💧" },
    ],
  },
  {
    slug: "desserts",
    label: "Pencuci Mulut",
    emoji: "🍧",
    subs: [
      { id: "all", label: "Semua Pencuci Mulut", emoji: "✨" },
      { id: "tradisional", label: "Tradisional", emoji: "🍡" },
      { id: "ais", label: "Ais & Sejuk", emoji: "🍨" },
      { id: "kek", label: "Kek & Kuih", emoji: "🍰" },
    ],
  },
];

export function mainTabFor(slug: string): MainTab {
  return MAIN_TABS.find((t) => t.slug === slug) ?? MAIN_TABS[0];
}

export function subLabel(main: MainTab, subId: string): MenuItem {
  return main.subs.find((s) => s.id === subId) ?? { id: subId, label: subId, emoji: "•" };
}

/** Flat sub-id → display label map (all mains, excluding the "all" pseudo-tab). */
export const SUB_LABEL_BY_ID: Record<string, string> = Object.fromEntries(
  MAIN_TABS.flatMap((tab) =>
    tab.subs.filter((s) => s.id !== "all").map((s) => [s.id, s.label]),
  ),
);

/** Map a sub slug to its display label; unknown values (incl. "Tidak diketahui") pass through. */
export function subDisplayLabel(id: string): string {
  return SUB_LABEL_BY_ID[id] ?? id;
}
