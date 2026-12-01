/**
 * Shared seed/menu data — imported by db/seed.ts AND scripts/fetch-menu-images.ts.
 *
 * The 56-item Malay menu follows the approved customer-menu design
 * (app/code (3).html): main categories = food/drinks/desserts, second level
 * = `sub` slugs (see lib/menu-taxonomy.ts for labels/emoji).
 *
 * Each seeded item uses one distinct owner-provided photo from `menu_images/`,
 * copied into `public/menu/` with an `owner-` prefix. `imageQueries` remains
 * available for optional Commons backfills when no `imageFile` is set.
 */

export type SeedItem = {
  category: string;
  sub: string;
  name: string;
  /** Stable identity when a seeded dish is renamed. */
  seedKey?: string;
  description: string;
  priceCents: number;
  sortOrder: number;
  /** Exact filename under public/menu/. */
  imageFile?: string;
  /** Commons search terms used by images:fetch when imageFile is absent. */
  imageQueries?: string[];
};

/** kebab-case slug used for image files + credits. */
export function slugify(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export const SEED_CATEGORIES = [
  { slug: "food", name: "Makanan", sortOrder: 1 },
  { slug: "drinks", name: "Minuman", sortOrder: 2 },
  { slug: "desserts", name: "Pencuci Mulut", sortOrder: 3 },
] as const;

export const SEED_MENU: SeedItem[] = [
  /* ── MAKANAN · Tomyam & Sup ── */
  { category: "food", sub: "tomyam", name: "Tomyam Ayam", description: "Kuah tomyam segar dengan ayam, serai dan daun limau.", priceCents: 1000, sortOrder: 1, imageFile: "owner-tomyam-ayam.jpg" },
  { category: "food", sub: "tomyam", name: "Tomyam Daging", description: "Daging lembut dalam kuah tomyam pekat dan pedas.", priceCents: 1100, sortOrder: 2, imageFile: "owner-tomyam-daging.png" },
  { category: "food", sub: "tomyam", name: "Tomyam Seafood", description: "Udang, sotong dan ikan segar dalam kuah tomyam.", priceCents: 1400, sortOrder: 3, imageFile: "owner-tomyam-seafood.jpg" },
  { category: "food", sub: "tomyam", name: "Tomyam Campur", description: "Ayam, udang dan sayur segar direneh bersama.", priceCents: 1300, sortOrder: 4, imageFile: "owner-tomyam-campur.jpg" },
  { category: "food", sub: "tomyam", name: "Sup Ekor", description: "Sup ekor sapi mereneh lama, pekat berlemak.", priceCents: 1500, sortOrder: 5, imageFile: "owner-sup-ekor.png" },
  { category: "food", sub: "tomyam", name: "Sup Tulang", description: "Tulang sapi empuk dengan sup herba panas.", priceCents: 1000, sortOrder: 6, imageFile: "owner-sup-tulang.jpg" },

  /* ── MAKANAN · Ayam ── */
  { category: "food", sub: "ayam", name: "Ayam Paprik", description: "Ayam bersos paprik, pedas manis dengan bawang.", priceCents: 950, sortOrder: 7, imageFile: "owner-ayam-paprik.png" },
  { category: "food", sub: "ayam", name: "Ayam Goreng Kunyit", description: "Ayam goreng berempah kunyit, rangup dan wangi.", priceCents: 900, sortOrder: 8, imageFile: "owner-ayam-goreng-kunyit.png" },
  { category: "food", sub: "ayam", name: "Ayam Buttermilk", seedKey: "Ayam Butter", description: "Ayam rangup disalut sos buttermilk berkrim.", priceCents: 1150, sortOrder: 9, imageFile: "owner-ayam-buttermilk.png" },
  { category: "food", sub: "ayam", name: "Ayam Tiga Rasa", description: "Manis, masam dan pedas dalam satu hidangan.", priceCents: 1100, sortOrder: 10, imageFile: "owner-ayam-tiga-rasa.png" },

  /* ── MAKANAN · Daging ── */
  { category: "food", sub: "daging", name: "Daging Merah", description: "Daging berkuah pekat, pedas manis kegemaran.", priceCents: 1050, sortOrder: 11, imageFile: "owner-daging-merah.png" },
  { category: "food", sub: "daging", name: "Daging Lada Hitam", description: "Daging dimasak bersama sos lada hitam yang harum.", priceCents: 1100, sortOrder: 12, imageFile: "owner-daging-lada-hitam.png" },
  { category: "food", sub: "daging", name: "Daging Paprik", description: "Daging dimasak sos paprik bersama bawang.", priceCents: 1050, sortOrder: 13, imageFile: "owner-daging-paprik.png" },

  /* ── MAKANAN · Ikan Siakap ── */
  { category: "food", sub: "siakap", name: "Siakap Tiga Rasa", seedKey: "Siakap 3 Rasa", description: "Siakap goreng disiram sos tiga rasa segar.", priceCents: 3800, sortOrder: 14, imageFile: "owner-siakap-tiga-rasa.png" },
  { category: "food", sub: "siakap", name: "Siakap Stim Limau", description: "Siakap stim dengan limau kasturi dan herba.", priceCents: 3800, sortOrder: 15, imageFile: "owner-siakap-stim-limau.png" },

  /* ── MAKANAN · Sotong ── */
  { category: "food", sub: "sotong", name: "Sotong Celup Tepung", seedKey: "Sotong Goreng Tepung", description: "Sotong rangup disalut tepung pedas.", priceCents: 1400, sortOrder: 16, imageFile: "owner-sotong-celup-tepung.png" },

  /* ── MAKANAN · Udang ── */
  { category: "food", sub: "udang", name: "Udang Buttermilk", seedKey: "Udang Butter", description: "Udang segar dalam sos buttermilk berkrim.", priceCents: 1500, sortOrder: 17, imageFile: "owner-udang-buttermilk.png" },

  /* ── MAKANAN · Western Food ── */
  { category: "food", sub: "western", name: "Chicken Grill", seedKey: "Potongan Ayam Rangup", description: "Ayam panggang bersama kentang dan sos lada hitam.", priceCents: 1590, sortOrder: 18, imageFile: "owner-chicken-grill.png" },
  { category: "food", sub: "western", name: "Kambing Panggang", description: "Kambing panggang bersama kentang dan sos herba.", priceCents: 2490, sortOrder: 19, imageFile: "owner-kambing-panggang.png" },
  { category: "food", sub: "western", name: "Fish n Chips", seedKey: "Ikan Goreng & Kentang", description: "Ikan bersalut tepung rangup, dihidang bersama kentang.", priceCents: 1650, sortOrder: 20, imageFile: "owner-fish-n-chips.png" },
  { category: "food", sub: "western", name: "Spaghetti Carbonara", seedKey: "Spageti Karbonara", description: "Spageti berkrim bersama daging dan keju parut.", priceCents: 1550, sortOrder: 21, imageFile: "owner-spaghetti-carbonara.png" },

  /* ── MAKANAN · Sayur ── */
  { category: "food", sub: "sayur", name: "Kailan Ikan Masin", description: "Kailan rangup bersama ikan masin yang gurih.", priceCents: 900, sortOrder: 22, imageFile: "owner-kailan-ikan-masin.png" },
  { category: "food", sub: "sayur", name: "Kangkung Belacan", description: "Kangkung tumis belacan, pedas dan wangi.", priceCents: 700, sortOrder: 23, imageFile: "owner-kangkung-belacan.png" },

  /* ── MAKANAN · Nasi Goreng ── */
  { category: "food", sub: "nasi", name: "Nasi Goreng Kampung", description: "Nasi goreng kampung dengan ikan bilis dan telur.", priceCents: 850, sortOrder: 24, imageFile: "owner-nasi-goreng-kampung.png" },
  { category: "food", sub: "nasi", name: "Nasi Goreng USA", description: "Nasi goreng berapi dengan ayam dan telur.", priceCents: 1150, sortOrder: 25, imageFile: "owner-nasi-goreng-usa.png" },
  { category: "food", sub: "nasi", name: "Nasi Goreng Pattaya", description: "Nasi goreng istimewa bersalut telur lembut.", priceCents: 1000, sortOrder: 26, imageFile: "owner-nasi-goreng-pattaya.png" },

  /* ── MAKANAN · Mee & Bihun ── */
  { category: "food", sub: "mee", name: "Mi Goreng Mamak", seedKey: "Mee Goreng Mamak", description: "Mee goreng mamak, pedas manis dan berkuah.", priceCents: 850, sortOrder: 27, imageFile: "owner-mi-goreng-mamak.png" },
  { category: "food", sub: "mee", name: "Maggi Tomyam", description: "Maggi tomyam panas, ringkas dan menyegarkan.", priceCents: 900, sortOrder: 28, imageFile: "owner-maggi-tomyam.png" },

  /* ── MAKANAN · Hotplate ── */
  { category: "food", sub: "hotplate", name: "Mi Claypot", seedKey: "Mi Panas Berdesir", description: "Mi berkuah pekat, dihidang panas dalam claypot.", priceCents: 1100, sortOrder: 29, imageFile: "owner-mi-claypot.png" },

  /* ── MINUMAN · Sejuk ── */
  { category: "drinks", sub: "sejuk", name: "Teh Ais", seedKey: "Teh Tarik Ais", description: "Teh susu sejuk dengan ais, lemak dan manis.", priceCents: 350, sortOrder: 1, imageFile: "owner-teh-ais.jpg" },
  { category: "drinks", sub: "sejuk", name: "Milo Ais", description: "Milo sejuk pekat, kegemaran sekeluarga.", priceCents: 450, sortOrder: 2, imageFile: "owner-milo-ais.jpg" },
  { category: "drinks", sub: "sejuk", name: "Sirap Ais", description: "Sirap merah sejuk bersama ais.", priceCents: 300, sortOrder: 3, imageFile: "owner-sirap-ais.jpg" },
  { category: "drinks", sub: "sejuk", name: "Limau Ais", seedKey: "Air Limau Ais", description: "Limau segar diperas, masam manis menyegarkan.", priceCents: 350, sortOrder: 4, imageFile: "owner-limau-ais.jpg" },
  { category: "drinks", sub: "sejuk", name: "Thai Milk Tea", seedKey: "Teh Susu Thai", description: "Teh susu Thai yang harum dan lemak manis.", priceCents: 500, sortOrder: 5, imageFile: "owner-thai-milk-tea.jpg" },
  { category: "drinks", sub: "sejuk", name: "Sirap Bandung Ais", seedKey: "Air Bandung", description: "Sirap mawar dengan susu sejuk yang lemak.", priceCents: 450, sortOrder: 6, imageFile: "owner-sirap-bandung-ais.jpg" },

  /* ── MINUMAN · Panas ── */
  { category: "drinks", sub: "panas", name: "Teh Tarik", description: "Teh tarik klasik, lemak manis dan berbuih.", priceCents: 300, sortOrder: 7, imageFile: "owner-teh-tarik.jpg" },
  { category: "drinks", sub: "panas", name: "Kopi O", description: "Kopi hitam pekat, tanpa gula.", priceCents: 300, sortOrder: 8, imageFile: "owner-kopi-o.jpg" },
  { category: "drinks", sub: "panas", name: "Milo Panas", description: "Milo panas berkrim, menghangatkan.", priceCents: 400, sortOrder: 9, imageFile: "owner-milo-panas.jpg" },
  { category: "drinks", sub: "panas", name: "Horlick Panas", seedKey: "Horlicks Panas", description: "Horlicks panas dengan buih lembut.", priceCents: 400, sortOrder: 10, imageFile: "owner-horlick-panas.jpg" },

  /* ── MINUMAN · Ais Blended ── */
  { category: "drinks", sub: "blended", name: "Cappucino Frappe", seedKey: "Kapucino Kisar", description: "Kopi cappucino sejuk dikisar sehingga berkrim.", priceCents: 750, sortOrder: 11, imageFile: "owner-cappucino-frappe.jpg" },
  { category: "drinks", sub: "blended", name: "Oreo Frappe", seedKey: "Oreo Kisar", description: "Susu sejuk dikisar bersama biskut Oreo.", priceCents: 750, sortOrder: 12, imageFile: "owner-oreo-frappe.jpg" },
  { category: "drinks", sub: "blended", name: "Manggo Frappe", seedKey: "Mangga Kisar", description: "Mangga segar dikisar bersama ais dan susu.", priceCents: 850, sortOrder: 13, imageFile: "owner-manggo-frappe.jpg" },

  /* ── MINUMAN · Jus ── */
  { category: "drinks", sub: "jus", name: "Jus Tembikai", description: "Tembikai segar dikisar tanpa gula tambahan.", priceCents: 600, sortOrder: 14, imageFile: "owner-jus-tembikai.jpg" },
  { category: "drinks", sub: "jus", name: "Jus Oren", description: "Oren segar diperas, masam manis semula jadi.", priceCents: 550, sortOrder: 15, imageFile: "owner-jus-oren.jpg" },
  { category: "drinks", sub: "jus", name: "Jus Mangga", description: "Mangga harum manis dikisar pekat.", priceCents: 700, sortOrder: 16, imageFile: "owner-jus-mangga.jpg" },

  /* ── MINUMAN · Lain-lain ── */
  { category: "drinks", sub: "lain", name: "Ais Kosong", seedKey: "Air Mineral", description: "Air kosong sejuk bersama ais.", priceCents: 200, sortOrder: 17, imageFile: "owner-ais-kosong.jpg" },
  { category: "drinks", sub: "lain", name: "Air Tebu", description: "Tebu dipres segar, manis semula jadi.", priceCents: 450, sortOrder: 18, imageFile: "owner-air-tebu.jpg" },
  { category: "drinks", sub: "lain", name: "Air Kelapa", description: "Kelapa muda sejuk, segar dan lembut.", priceCents: 500, sortOrder: 19, imageFile: "owner-air-kelapa.jpg" },

  /* ── DESSERT · Tradisional ── */
  { category: "desserts", sub: "tradisional", name: "Pulut Mangga", description: "Pulut lembut bersama mangga dan santan.", priceCents: 950, sortOrder: 1, imageFile: "owner-pulut-mangga.jpg" },
  { category: "desserts", sub: "tradisional", name: "Cendol", description: "Cendol sejuk dengan gula melaka dan santan.", priceCents: 500, sortOrder: 2, imageFile: "owner-cendol.jpg" },
  { category: "desserts", sub: "tradisional", name: "Sagu Gula Melaka", seedKey: "Sago Gula Melaka", description: "Sago lembut disiram gula melaka dan santan.", priceCents: 650, sortOrder: 3, imageFile: "owner-sagu-gula-melaka.jpg" },
  { category: "desserts", sub: "tradisional", name: "Pengat Pisang", description: "Pisang direneh santan dengan gula melaka.", priceCents: 550, sortOrder: 4, imageFile: "owner-pengat-pisang.jpg" },

  /* ── DESSERT · Ais & Sejuk ── */
  { category: "desserts", sub: "ais", name: "Ais Kacang", description: "Ais parut dengan kacang, sirap dan santan.", priceCents: 600, sortOrder: 5, imageFile: "owner-ais-kacang.jpg" },
  { category: "desserts", sub: "ais", name: "ABC", description: "Ais batu campur pelbagai topping segar.", priceCents: 650, sortOrder: 6, imageFile: "owner-abc.jpg" },

  /* ── DESSERT · Kek & Kuih ── */
  { category: "desserts", sub: "kek", name: "Kek Moist", seedKey: "Kek Coklat Cair", description: "Kek coklat moist yang lembut dengan inti cair.", priceCents: 990, sortOrder: 7, imageFile: "owner-kek-moist.jpg" },
  { category: "desserts", sub: "kek", name: "Kuih Seri Muka", description: "Lapisan pandan dan pulut yang lembut.", priceCents: 400, sortOrder: 8, imageFile: "owner-kuih-seri-muka.jpg" },
];

export const TABLE_COUNT = 20;

/** Public path for a seed item's image. */
export function imageUrlFor(item: Pick<SeedItem, "name" | "imageFile">): string {
  const file = item.imageFile ?? `${slugify(item.name)}.jpg`;
  return `/menu/${file}`;
}
