import { NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { tables } from "@/db/schema";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const activeTables = await db
      .select({ id: tables.id, tableNumber: tables.tableNumber })
      .from(tables)
      .where(eq(tables.isActive, true))
      .orderBy(asc(tables.tableNumber));

    return NextResponse.json({ tables: activeTables }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const err = error instanceof Error ? error : null;
    const cause = err && err.cause instanceof Error ? err.cause : null;
    const code =
      (cause && "code" in cause ? String((cause as { code?: unknown }).code) : null) ??
      (err && "code" in err ? String((err as { code?: unknown }).code) : null);
    console.error("GET /api/tables failed:", {
      message: err?.message ?? String(error),
      cause: cause?.message ?? (err?.cause ? String(err.cause) : null),
      code,
    });
    return NextResponse.json({ error: "internal" }, { status: 500 });
  }
}
