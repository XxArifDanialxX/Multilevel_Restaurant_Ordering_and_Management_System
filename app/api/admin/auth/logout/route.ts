import { NextResponse } from "next/server";
import { OWNER_COOKIE, ownerCookieOptions, requireOwner } from "@/lib/owner-auth";
export async function POST(req: Request) {
  const auth = await requireOwner(req);
  if (!auth.owner) return NextResponse.json({ error: "unauthorized" }, { status: auth.status });
  const response = NextResponse.json({ ok: true });
  response.cookies.set(OWNER_COOKIE, "", { ...ownerCookieOptions, maxAge: 0 });
  return response;
}
