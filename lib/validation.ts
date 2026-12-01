import { z } from "zod";
import { NextResponse } from "next/server";
import { ORDER_STATUSES, STAFF_ROLES } from "@/lib/constants";

/** Uniform 400 response for validation failures (Zod v4 → error.issues). */
export function validationError(issues: z.ZodError): NextResponse {
  return NextResponse.json(
    { error: "validation_error", issues: issues.issues },
    { status: 400 },
  );
}

/** Parse and validate a JSON request body; returns data or an error response. */
export async function parseBody<T extends z.ZodType>(
  schema: T,
  req: Request,
): Promise<{ ok: true; data: z.output<T> } | { ok: false; response: NextResponse }> {
  let json: unknown;
  try {
    json = await req.json();
  } catch {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "invalid_json" },
        { status: 400 },
      ),
    };
  }
  const result = schema.safeParse(json);
  if (!result.success) {
    return { ok: false, response: validationError(result.error) };
  }
  return { ok: true, data: result.data };
}

/* ── Schemas ───────────────────────────────────────────── */

export const loginSchema = z.object({
  pin: z.string().regex(/^\d{4}$/),
  staffCode: z.string().trim().toUpperCase().regex(/^STF\d{3,}$/),
  role: z.enum(STAFF_ROLES),
});

export const createOrderSchema = z
  .object({
    isTakeaway: z.boolean(),
    tableId: z.number().int().positive().nullable().optional(),
    note: z.string().trim().max(300).optional(),
    items: z
      .array(
        z.object({
          menuItemId: z.number().int().positive(),
          quantity: z.number().int().min(1).max(50),
        }),
      )
      .min(1, "Cart is empty")
      .max(100),
  })
  .superRefine((val, ctx) => {
    if (!val.isTakeaway && !val.tableId) {
      ctx.addIssue({
        code: "custom",
        path: ["tableId"],
        message: "tableId is required for dine-in orders",
      });
    }
    if (val.isTakeaway && val.tableId) {
      ctx.addIssue({
        code: "custom",
        path: ["tableId"],
        message: "tableId must be omitted for takeaway orders",
      });
    }
    // Duplicate menu items in one cart are ambiguous — reject.
    const seen = new Set<number>();
    val.items.forEach((item, i) => {
      if (seen.has(item.menuItemId)) {
        ctx.addIssue({
          code: "custom",
          path: ["items", i, "menuItemId"],
          message: "duplicate menu item",
        });
      }
      seen.add(item.menuItemId);
    });
  });

export const statusQuerySchema = z.object({
  status: z
    .string()
    .min(1)
    .transform((s) => s.split(",").map((x) => x.trim()))
    .pipe(z.array(z.enum(ORDER_STATUSES)).min(1).max(ORDER_STATUSES.length)),
});

export const idParamSchema = z.coerce.number().int().positive();

/** PATCH /api/orders/[id]/pay body — payment method chosen in the cashier popup. */
export const payBodySchema = z.object({
  paymentMethod: z.enum(["cash", "qr"]),
});
