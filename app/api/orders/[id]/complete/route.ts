import { NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { activity, orderItems, orders } from "@/db/schema";
import { requireRole } from "@/lib/auth";
import { idParamSchema } from "@/lib/validation";
import { serializeOrder } from "@/lib/serialize";

export const dynamic = "force-dynamic";

/**
 * PATCH /api/orders/[id]/complete — kitchen closes the order.
 * Requires: status = kitchen_processing AND every item done.
 */
export async function PATCH(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireRole("kitchen");
  if (!auth.ok) {
    return NextResponse.json(
      { error: auth.status === 401 ? "unauthorized" : "forbidden" },
      { status: auth.status },
    );
  }

  const { id: idRaw } = await params;
  const parsedId = idParamSchema.safeParse(idRaw);
  if (!parsedId.success) {
    return NextResponse.json({ error: "invalid_id" }, { status: 400 });
  }
  const orderId = parsedId.data;

  try {
    const [order] = await db
      .select()
      .from(orders)
      .where(eq(orders.id, orderId))
      .limit(1);
    if (!order) {
      return NextResponse.json({ error: "not_found" }, { status: 404 });
    }

    // All items must be done before completing
    const pendingItems = await db
      .select({ id: orderItems.id })
      .from(orderItems)
      .where(
        and(eq(orderItems.orderId, orderId), eq(orderItems.itemStatus, "pending")),
      )
      .limit(1);

    if (pendingItems.length > 0) {
      return NextResponse.json(
        { error: "items_pending" },
        { status: 409 },
      );
    }

    const [updated] = await db.transaction(async (tx) => {
      const result = await tx.update(orders)
        .set({ status: "completed", completedAt: sql`now()` })
        .where(and(eq(orders.id, orderId), eq(orders.status, "kitchen_processing")))
        .returning();
      if (result[0]) await tx.insert(activity).values({ actorType: "staff", actorId: auth.session.staffId, action: "order_completed", entityType: "order", entityId: orderId });
      return result;
    });

    if (!updated) {
      return NextResponse.json(
        { error: "invalid_transition", status: order.status },
        { status: 409 },
      );
    }
    return NextResponse.json({ order: serializeOrder(updated) });
  } catch (err) {
    console.error(`PATCH /api/orders/${orderId}/complete failed:`, err);
    return NextResponse.json({ error: "internal" }, { status: 500 });
  }
}
