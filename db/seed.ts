import { config } from "dotenv";
import { drizzle } from "drizzle-orm/node-postgres";
import { eq } from "drizzle-orm";
import { Pool } from "pg";
import { pgPoolOptions } from "../lib/db";
import {
  categories,
  menuItems,
  staff,
  tables,
} from "./schema";
import {
  SEED_CATEGORIES,
  SEED_MENU,
  TABLE_COUNT,
  imageUrlFor,
} from "./seed-data";

config({ path: ".env.local" });

const url = process.env.DATABASE_URL;
if (!url) {
  throw new Error("DATABASE_URL missing — create .env.local (README §3.2)");
}

async function main() {
  const pool = new Pool(pgPoolOptions(url!, { max: 4 }));
  const db = drizzle(pool);

  try {
    // Tables (upsert by unique table_number)
    for (let n = 1; n <= TABLE_COUNT; n++) {
      await db
        .insert(tables)
        .values({ tableNumber: n, isActive: true })
        .onConflictDoUpdate({
          target: tables.tableNumber,
          set: { isActive: true },
        });
    }

    // Categories (upsert by unique slug)
    for (const c of SEED_CATEGORIES) {
      await db
        .insert(categories)
        .values({ ...c })
        .onConflictDoUpdate({
          target: categories.slug,
          set: { name: c.name, sortOrder: c.sortOrder },
        });
    }

    // Preserve owner edits, availability, and historical order references.
    const catRows = await db.select().from(categories);
    const catIdBySlug = new Map(catRows.map((r) => [r.slug, r.id]));
    const existingMenu = await db.select().from(menuItems);
    const menuByName = new Map(existingMenu.map((item) => [item.seedKey ?? item.name, item]));
    const menuBySlot = new Map(existingMenu.filter((item) => item.sortOrder > 0 && !item.seedKey).map((item) => [`${item.categoryId}:${item.sortOrder}`, item]));
    for (const item of SEED_MENU) {
      const seedKey = item.seedKey ?? item.name;
      const categoryId = catIdBySlug.get(item.category);
      if (!categoryId) throw new Error(`Category missing: ${item.category}`);
      const existing = menuByName.get(seedKey) ?? menuBySlot.get(`${categoryId}:${item.sortOrder}`);
      if (existing) {
        if (!existing.seedKey) await db.update(menuItems).set({ seedKey }).where(eq(menuItems.id, existing.id));
        const imageUrl = imageUrlFor(item);
        if (!existing.seedKey && !existing.imageUrl && imageUrl) await db.update(menuItems).set({ imageUrl }).where(eq(menuItems.id, existing.id));
        continue;
      }
      await db.insert(menuItems).values({
        categoryId,
        name: item.name,
        description: item.description,
        priceCents: item.priceCents,
        imageUrl: imageUrlFor(item),
        subCategory: item.sub,
        isAvailable: true,
        sortOrder: item.sortOrder,
        seedKey,
      });
    }

    // Report
    const count = async <T extends { id: number }>(q: Promise<T[]>) =>
      (await q).length;
    const [t, c, m, s] = await Promise.all([
      count(db.select({ id: tables.id }).from(tables)),
      count(db.select({ id: categories.id }).from(categories)),
      count(db.select({ id: menuItems.id }).from(menuItems)),
      count(db.select({ id: staff.id }).from(staff)),
    ]);
    const rows = await db.select({ imageUrl: menuItems.imageUrl }).from(menuItems);
    const imageCount = rows.filter((r) => r.imageUrl !== null).length;

    console.log("Seed complete:");
    console.log(`  tables      → ${t}`);
    console.log(`  categories  → ${c}`);
    console.log(`  menu_items  → ${m} (${imageCount} with image_url)`);
    console.log(`  staff       → ${s}`);
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
