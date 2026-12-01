import { NextResponse } from "next/server";
import { and, asc, eq, isNull } from "drizzle-orm";
import { db } from "@/lib/db";
import { categories, menuItems, tables } from "@/db/schema";

export const dynamic = "force-dynamic";

/** GET /api/menu — categories + available menu items + active tables. */
export async function GET() {
  try {
    const cats = await db
      .select()
      .from(categories)
      .orderBy(asc(categories.sortOrder), asc(categories.id));

    const items = await db
      .select()
      .from(menuItems)
      .where(and(eq(menuItems.isAvailable, true), isNull(menuItems.archivedAt)))
      .orderBy(asc(menuItems.sortOrder), asc(menuItems.id));

    const activeTables = await db
      .select({ id: tables.id, tableNumber: tables.tableNumber })
      .from(tables)
      .where(eq(tables.isActive, true))
      .orderBy(asc(tables.tableNumber));

    return NextResponse.json(
      {
        categories: cats.map((c) => ({
          id: c.id,
          slug: c.slug,
          name: c.name,
          sortOrder: c.sortOrder,
        })),
        menuItems: items.map((i) => ({
          id: i.id,
          categoryId: i.categoryId,
          name: i.name,
          description: i.description,
          priceCents: i.priceCents,
          imageUrl: i.imageUrl,
          subCategory: i.subCategory,
        })),
        tables: activeTables,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (err) {
    console.error("GET /api/menu failed:", err);
    return NextResponse.json({ error: "internal" }, { status: 500 });
  }
}
