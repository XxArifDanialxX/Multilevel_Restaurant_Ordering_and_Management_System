import { NextResponse } from "next/server";
import { and, eq, isNull } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { staff, staffPermissions } from "@/db/schema";
import { signSession } from "@/lib/auth";
import { SESSION_COOKIE, SESSION_MAX_AGE_SECONDS } from "@/lib/constants";
import { loginSchema, parseBody } from "@/lib/validation";
import { clearAttempts, reserveAttempt } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";
export async function POST(req: Request) {
  const parsed = await parseBody(loginSchema, req);
  if (!parsed.ok) return parsed.response;
  const { pin, role, staffCode } = parsed.data;
  const identity = `${staffCode}:${role}`;
  const invalid = () => NextResponse.json({ error: "invalid_pin" }, { status: 401 });
  try {
    if (!await reserveAttempt("staff", identity, req)) return NextResponse.json({ error: "temporarily_locked" }, { status: 429 });
    const [person] = await db.select().from(staff).where(and(eq(staff.staffCode, staffCode), eq(staff.isActive, true))).limit(1);
    const [permission] = person ? await db.select().from(staffPermissions).where(and(eq(staffPermissions.staffId, person.id), eq(staffPermissions.system, role), isNull(staffPermissions.revokedAt))).limit(1) : [];
    const matched = permission?.pinHash ? await bcrypt.compare(pin, permission.pinHash) : false;
    if (!person || !matched) return invalid();
    await clearAttempts("staff", identity, req);
    const token = await signSession({ staffId: person.id, name: person.name, role, version: person.sessionVersion, permissionVersion: permission!.sessionVersion });
    const response = NextResponse.json({ staff: { id: person.id, staffCode, name: person.name, role } });
    response.cookies.set(SESSION_COOKIE, token, { httpOnly: true, sameSite: "lax", path: "/", secure: process.env.NODE_ENV === "production", maxAge: SESSION_MAX_AGE_SECONDS });
    return response;
  } catch (error) {
    const err = error instanceof Error ? error : null;
    const cause = err && err.cause instanceof Error ? err.cause : null;
    console.error("Staff login failed:", {
      message: err?.message ?? String(error),
      cause: cause?.message ?? (err?.cause ? String(err.cause) : null),
    });
    return NextResponse.json({ error: "internal" }, { status: 500 });
  }
}
