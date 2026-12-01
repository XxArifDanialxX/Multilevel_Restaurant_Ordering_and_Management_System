import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { activity, orderItems, orders } from "@/db/schema";
import { requireRole } from "@/lib/auth";
import { idParamSchema } from "@/lib/validation";
import { serializeItem, serializeOrder } from "@/lib/serialize";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string; itemId: string }> };

/**
 * PATCH /api/orders/[id]/items/[itemId]/undo — kitchen reverts a mistake.
 * done → pending. If the order had no remaining done items and was
 * kitchen_processing, it returns to `paid`.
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
      .set({ itemStatus: "pending", doneAt: null })
      .where(
        and(
          eq(orderItems.id, itemId),
          eq(orderItems.orderId, orderId),
          eq(orderItems.itemStatus, "done"),
        ),
      )
      .returning();

    if (!updatedItem) return null;

    const remainingDone = await tx
      .select({ id: orderItems.id })
      .from(orderItems)
      .where(and(eq(orderItems.orderId, orderId), eq(orderItems.itemStatus, "done")))
      .limit(1);

    if (remainingDone.length === 0) {
      await tx.update(orders).set({ status: "paid" }).where(and(eq(orders.id, orderId), eq(orders.status, "kitchen_processing")));
    }
    await tx.insert(activity).values({ actorType: "staff", actorId: auth.session.staffId, action: "dish_reopened", entityType: "order_item", entityId: itemId });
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
    console.error(`PATCH .../undo failed:`, err);
    return NextResponse.json({ error: "internal" }, { status: 500 });
  }
}
