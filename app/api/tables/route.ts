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
    console.error("GET /api/tables failed:", error);
    return NextResponse.json({ error: "internal" }, { status: 500 });
  }
}
