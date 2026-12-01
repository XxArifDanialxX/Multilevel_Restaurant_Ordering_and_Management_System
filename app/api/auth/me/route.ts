import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";

export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "private, no-store" };

/** GET /api/auth/me — current session info (or 401). */
export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401, headers: noStore });
  }
  return NextResponse.json(
    {
      staff: {
        id: session.staffId,
        name: session.name,
        role: session.role,
      },
    },
    { headers: noStore },
  );
}
