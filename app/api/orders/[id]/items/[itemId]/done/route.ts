import { NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { activity, orderItems, orders } from "@/db/schema";
import { requireRole } from "@/lib/auth";
import { idParamSchema } from "@/lib/validation";
import { serializeItem, serializeOrder } from "@/lib/serialize";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string; itemId: string }> };

/**
 * PATCH /api/orders/[id]/items/[itemId]/done — kitchen marks an item prepared.
 * First done item also promotes the order: paid → kitchen_processing.
 */
export async function PATCH(_req: Request, { params }: Params) {
  const auth = await requireRole("kitchen");
  if (!auth.ok) {
    return NextResponse.json(
      { error: auth.status === 401 ? "unauthorized" : "forbidden" },
      { status: auth.status },
    );
  }

  const { id: idRaw, itemId: itemIdRaw } = await params;
  const parsedOrder = idParamSchema.safeParse(idRaw);
  const parsedItem = idParamSchema.safeParse(itemIdRaw);
  if (!parsedOrder.success || !parsedItem.success) {
    return NextResponse.json({ error: "invalid_id" }, { status: 400 });
  }
  const orderId = parsedOrder.data;
  const itemId = parsedItem.data;

  try {
    const outcome = await db.transaction(async (tx) => {
    const [updatedItem] = await tx
      .update(orderItems)
      .set({ itemStatus: "done", doneAt: sql`now()` })
      .where(
        and(
          eq(orderItems.id, itemId),
          eq(orderItems.orderId, orderId),
          eq(orderItems.itemStatus, "pending"),
        ),
      )
      .returning();

    if (!updatedItem) return null;

    await tx
      .update(orders)
      .set({ status: "kitchen_processing" })
      .where(and(eq(orders.id, orderId), eq(orders.status, "paid")));
    await tx.insert(activity).values({ actorType: "staff", actorId: auth.session.staffId, action: "dish_completed", entityType: "order_item", entityId: itemId });

    const [order] = await tx.select().from(orders).where(eq(orders.id, orderId)).limit(1);
    const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, orderId)).orderBy(orderItems.id);
    return { updatedItem, order, items };
    });

    if (!outcome) {
      const [existing] = await db
        .select({
          id: orderItems.id,
          orderId: orderItems.orderId,
          itemStatus: orderItems.itemStatus,
        })
        .from(orderItems)
        .where(eq(orderItems.id, itemId))
        .limit(1);
      if (!existing || existing.orderId !== orderId) {
        return NextResponse.json({ error: "not_found" }, { status: 404 });
      }
      return NextResponse.json(
        { error: "invalid_transition", itemStatus: existing.itemStatus },
        { status: 409 },
      );
    }

    return NextResponse.json({
      item: serializeItem(outcome.updatedItem),
      order: { ...serializeOrder(outcome.order!), items: outcome.items.map(serializeItem) },
    });
  } catch (err) {
    console.error(`PATCH /api/orders/${orderId}/items/${itemId}/done failed:`, err);
    return NextResponse.json({ error: "internal" }, { status: 500 });
  }
}
