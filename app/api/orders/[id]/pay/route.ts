import { NextResponse } from "next/server";
import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { activity, cashierShifts, orders } from "@/db/schema";
import { requireRole } from "@/lib/auth";
import { idParamSchema, parseBody, payBodySchema } from "@/lib/validation";
import { serializeOrder } from "@/lib/serialize";

export const dynamic = "force-dynamic";

/**
 * PATCH /api/orders/[id]/pay — cashier confirms physical payment.
 * Body: { paymentMethod: "cash" | "qr" } (required — chosen in the popup).
 * pending_payment → paid (conditional update; 409 on invalid transition).
 */
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireRole("cashier");
  if (!auth.ok) {
    return NextResponse.json(
      { error: auth.status === 401 ? "unauthorized" : "forbidden" },
      { status: auth.status },
    );
  }

  const body = await parseBody(payBodySchema, req);
  if (!body.ok) return body.response;

  const { id: idRaw } = await params;
  const parsedId = idParamSchema.safeParse(idRaw);
  if (!parsedId.success) {
    return NextResponse.json({ error: "invalid_id" }, { status: 400 });
  }

  try {
    const updated = await db.transaction(async (tx) => {
      const [shift] = await tx.select({ id: cashierShifts.id }).from(cashierShifts).where(and(eq(cashierShifts.staffId, auth.session.staffId), isNull(cashierShifts.endedAt))).orderBy(desc(cashierShifts.startedAt)).limit(1);
      const [paid] = await tx.update(orders).set({
        status: "paid", paidAt: sql`now()`, paymentMethod: body.data.paymentMethod,
        paidByStaffId: auth.session.staffId, cashierShiftId: shift?.id ?? null,
      }).where(and(eq(orders.id, parsedId.data), eq(orders.status, "pending_payment"))).returning();
      if (paid) await tx.insert(activity).values({ actorType: "staff", actorId: auth.session.staffId, action: "payment_confirmed", entityType: "order", entityId: paid.id, detail: body.data.paymentMethod });
      return paid;
    });

    if (!updated) {
      const [existing] = await db
        .select({ id: orders.id, status: orders.status })
        .from(orders)
        .where(eq(orders.id, parsedId.data))
        .limit(1);
      if (!existing) {
        return NextResponse.json({ error: "not_found" }, { status: 404 });
      }
      return NextResponse.json(
        { error: "invalid_transition", status: existing.status },
        { status: 409 },
      );
    }

    return NextResponse.json({ order: serializeOrder(updated) });
  } catch (err) {
    console.error(`PATCH /api/orders/${idRaw}/pay failed:`, err);
    return NextResponse.json({ error: "internal" }, { status: 500 });
  }
}
