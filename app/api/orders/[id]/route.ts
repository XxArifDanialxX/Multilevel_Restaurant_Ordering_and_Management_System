import { NextResponse } from "next/server";
import { asc, eq, inArray } from "drizzle-orm";
import { db } from "@/lib/db";
import { menuItems, orderItems, orders, tables } from "@/db/schema";
import { idParamSchema } from "@/lib/validation";
import { serializeItem, serializeOrder } from "@/lib/serialize";

export const dynamic = "force-dynamic";

/**
 * GET /api/orders/[id] — single order + items (customer confirmation polling).
 * Returns status + item data only (no staff information).
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id: idRaw } = await params;
  const parsedId = idParamSchema.safeParse(idRaw);
  if (!parsedId.success) {
    return NextResponse.json({ error: "invalid_id" }, { status: 400 });
  }

  try {
    const [order] = await db
      .select()
      .from(orders)
      .where(eq(orders.id, parsedId.data))
      .limit(1);

    if (!order) {
      return NextResponse.json({ error: "not_found" }, { status: 404 });
    }

    const items = await db
      .select()
      .from(orderItems)
      .where(eq(orderItems.orderId, order.id))
      .orderBy(asc(orderItems.id));

    // Photos for the confirmation screen (menu items may have been removed)
    const menuItemIds = items
      .map((i) => i.menuItemId)
      .filter((id): id is number => id !== null);
    const photos = menuItemIds.length
      ? await db
          .select({ id: menuItems.id, imageUrl: menuItems.imageUrl })
          .from(menuItems)
          .where(inArray(menuItems.id, menuItemIds))
      : [];
    const photoById = new Map(photos.map((p) => [p.id, p.imageUrl]));

    // Table number for dine-in (null for takeaway)
    let tableNumber: number | null = null;
    if (order.tableId !== null) {
      const [t] = await db
        .select({ tableNumber: tables.tableNumber })
        .from(tables)
        .where(eq(tables.id, order.tableId))
        .limit(1);
      tableNumber = t?.tableNumber ?? null;
    }

    return NextResponse.json(
      {
        order: {
          ...serializeOrder(order),
          tableNumber,
          items: items.map((i) => ({
            ...serializeItem(i),
            imageUrl:
              i.menuItemId !== null
                ? (photoById.get(i.menuItemId) ?? null)
                : null,
          })),
        },
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (err) {
    const error = err instanceof Error ? err : null;
    const cause = error && error.cause instanceof Error ? error.cause : null;
    console.error(`GET /api/orders/${idRaw} failed:`, {
      message: error?.message ?? String(err),
      cause: cause?.message ?? (error?.cause ? String(error.cause) : null),
    });
    return NextResponse.json({ error: "internal" }, { status: 500 });
  }
}
