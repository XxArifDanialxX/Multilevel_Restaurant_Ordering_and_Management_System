import { NextResponse } from "next/server";
import { and, asc, eq, inArray, isNull } from "drizzle-orm";
import { db, pool } from "@/lib/db";
import { menuItems, orderItems, orders, tables } from "@/db/schema";
import { requireAnyStaff } from "@/lib/auth";
import { serializeItem, serializeOrder } from "@/lib/serialize";
import { createOrderSchema, parseBody, statusQuerySchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

/**
 * GET /api/orders?status=paid,kitchen_processing
 * Staff list of orders (with items), oldest first.
 */
export async function GET(req: Request) {
  const auth = await requireAnyStaff();
  if (!auth.ok) {
    return NextResponse.json(
      { error: auth.status === 401 ? "unauthorized" : "forbidden" },
      { status: auth.status },
    );
  }

  try {
    const url = new URL(req.url);
    const parsed = statusQuerySchema.safeParse({
      status: url.searchParams.get("status") ?? "",
    });
    if (!parsed.success) {
      return NextResponse.json(
        { error: "validation_error", issues: parsed.error.issues },
        { status: 400 },
      );
    }
    const statuses = parsed.data.status;

    const rows = await db
      .select()
      .from(orders)
      .where(inArray(orders.status, statuses))
      .orderBy(asc(orders.createdAt), asc(orders.id));

    const orderIds = rows.map((o) => o.id);
    const items = orderIds.length
      ? await db
          .select()
          .from(orderItems)
          .where(inArray(orderItems.orderId, orderIds))
          .orderBy(asc(orderItems.id))
      : [];

    const itemsByOrder = new Map<number, typeof items>();
    for (const item of items) {
      const list = itemsByOrder.get(item.orderId) ?? [];
      list.push(item);
      itemsByOrder.set(item.orderId, list);
    }

    // Resolve table numbers for dine-in orders (so UIs show "Table 5")
    const tableIds = [
      ...new Set(
        rows
          .map((o) => o.tableId)
          .filter((id): id is number => id !== null),
      ),
    ];
    const tableRows = tableIds.length
      ? await db
          .select({ id: tables.id, tableNumber: tables.tableNumber })
          .from(tables)
          .where(inArray(tables.id, tableIds))
      : [];
    const tableNumberById = new Map(tableRows.map((t) => [t.id, t.tableNumber]));

    return NextResponse.json(
      {
        orders: rows.map((o) => ({
          ...serializeOrder(o),
          tableNumber:
            o.tableId !== null
              ? (tableNumberById.get(o.tableId) ?? null)
              : null,
          items: (itemsByOrder.get(o.id) ?? []).map(serializeItem),
        })),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (err) {
    console.error("GET /api/orders failed:", err);
    return NextResponse.json({ error: "internal" }, { status: 500 });
  }
}

/**
 * POST /api/orders — create an order (status pending_payment).
 * Server recomputes the total from current menu prices.
 */
export async function POST(req: Request) {
  const parsedBody = await parseBody(createOrderSchema, req);
  if (!parsedBody.ok) return parsedBody.response;
  const body = parsedBody.data;

  try {
    const menuItemIds = body.items.map((i) => i.menuItemId);
    const menuRows = await db
      .select()
      .from(menuItems)
      .where(and(inArray(menuItems.id, menuItemIds), isNull(menuItems.archivedAt)));

    const menuById = new Map(menuRows.map((m) => [m.id, m]));

    // Reject missing or unavailable items (422)
    const problems: string[] = [];
    for (const line of body.items) {
      const m = menuById.get(line.menuItemId);
      if (!m) problems.push(`menu item ${line.menuItemId} not found`);
      else if (!m.isAvailable) problems.push(`${m.name} is unavailable`);
    }
    if (problems.length > 0) {
      return NextResponse.json(
        { error: "unprocessable", problems },
        { status: 422 },
      );
    }

    // Validate dine-in table exists
    if (!body.isTakeaway) {
      const tableId = body.tableId!;
      const [tableRow] = await db
        .select()
        .from(tables)
        .where(and(eq(tables.id, tableId), eq(tables.isActive, true)));
      if (!tableRow) {
        return NextResponse.json(
          { error: "unprocessable", problems: ["invalid table"] },
          { status: 422 },
        );
      }
    }

    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const locked = await client.query<{ id: number; name: string; price_cents: number; category_id: number; sub_category: string | null; is_available: boolean }>(
        "SELECT id,name,price_cents,category_id,sub_category,is_available FROM menu_items WHERE id = ANY($1::int[]) AND archived_at IS NULL FOR SHARE",
        [menuItemIds],
      );
      const lockedById = new Map(locked.rows.map((item) => [item.id, item]));
      const unavailable = body.items.filter((line) => !lockedById.get(line.menuItemId)?.is_available);
      if (unavailable.length) {
        await client.query("ROLLBACK");
        return NextResponse.json({ error: "unprocessable", problems: ["Menu availability changed. Refresh and try again."] }, { status: 422 });
      }
      const totalCents = body.items.reduce((sum, line) => sum + lockedById.get(line.menuItemId)!.price_cents * line.quantity, 0);
      const orderRes = await client.query(
        `INSERT INTO orders (table_id, is_takeaway, status, total_cents, customer_note)
         VALUES ($1, $2, 'pending_payment', $3, $4)
         RETURNING id, table_id, is_takeaway, status, total_cents, created_at, paid_at, completed_at`,
        [
          body.isTakeaway ? null : body.tableId,
          body.isTakeaway,
          totalCents,
          body.note && body.note.length > 0 ? body.note : null,
        ],
      );
      const order = orderRes.rows[0];

      for (const line of body.items) {
        const m = lockedById.get(line.menuItemId)!;
        await client.query(
          `INSERT INTO order_items
             (order_id, menu_item_id, category_id_snapshot, sub_category_snapshot, name_snapshot, unit_price_cents, quantity, item_status)
           VALUES ($1, $2, $3, $4, $5, $6, $7, 'pending')`,
          [order.id, m.id, m.category_id, m.sub_category ?? null, m.name, m.price_cents, line.quantity],
        );
      }

      await client.query("COMMIT");
      return NextResponse.json(
        {
          order: {
            id: order.id,
            tableId: order.table_id,
            isTakeaway: order.is_takeaway,
            status: order.status,
            totalCents: order.total_cents,
            createdAt: order.created_at,
          },
        },
        { status: 201 },
      );
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  } catch (err) {
    console.error("POST /api/orders failed:", err);
    return NextResponse.json({ error: "internal" }, { status: 500 });
  }
}
