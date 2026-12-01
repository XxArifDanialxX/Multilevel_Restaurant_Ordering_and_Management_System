import { orderItems, orders } from "@/db/schema";

/** Order row shape returned to API clients. */
export function serializeOrder(o: typeof orders.$inferSelect) {
  return {
    id: o.id,
    tableId: o.tableId,
    isTakeaway: o.isTakeaway,
    status: o.status,
    paymentMethod: o.paymentMethod,
    customerNote: o.customerNote,
    totalCents: o.totalCents,
    createdAt: o.createdAt,
    paidAt: o.paidAt,
    completedAt: o.completedAt,
  };
}

/** Order line item shape returned to API clients. */
export function serializeItem(i: typeof orderItems.$inferSelect) {
  return {
    id: i.id,
    menuItemId: i.menuItemId,
    name: i.nameSnapshot,
    unitPriceCents: i.unitPriceCents,
    quantity: i.quantity,
    itemStatus: i.itemStatus,
    doneAt: i.doneAt,
  };
}
