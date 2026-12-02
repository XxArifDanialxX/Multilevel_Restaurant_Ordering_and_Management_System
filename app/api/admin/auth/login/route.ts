import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "@/lib/db";
import { owners } from "@/db/schema";
import { parseBody } from "@/lib/validation";
import { clearAttempts, reserveAttempt } from "@/lib/rate-limit";
import { OWNER_COOKIE, isOwnerSameOriginRequest, ownerCookieOptions, signOwner } from "@/lib/owner-auth";

export async function POST(req: Request) {
  if (!isOwnerSameOriginRequest(req)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const parsed = await parseBody(z.object({ email: z.string().trim().toLowerCase().pipe(z.email()), password: z.string().min(1) }), req);
  if (!parsed.ok) return parsed.response;
  const { email, password } = parsed.data;
  try {
    if (!await reserveAttempt("owner", email, req)) return NextResponse.json({ error: "temporarily_locked" }, { status: 429 });
    const [owner] = await db.select().from(owners).where(eq(owners.email, email)).limit(1);
    const valid = owner ? await bcrypt.compare(password, owner.passwordHash) : false;
    if (!owner || !valid) return NextResponse.json({ error: "invalid_credentials" }, { status: 401 });
    await clearAttempts("owner", email, req);
    const response = NextResponse.json({ ok: true });
    response.cookies.set(OWNER_COOKIE, await signOwner(owner.id, owner.sessionVersion), ownerCookieOptions);
    return response;
  } catch (error) {
    const err = error instanceof Error ? error : null;
    const cause = err && err.cause instanceof Error ? err.cause : null;
    const code =
      (cause && "code" in cause ? String((cause as { code?: unknown }).code) : "") ||
      (err && "code" in err ? String((err as { code?: unknown }).code) : "");
    console.error("Owner login failed:", {
      message: err?.message ?? String(error),
      cause: cause?.message ?? (err?.cause ? String(err.cause) : null),
      code: code || null,
    });
    if (["ECONNREFUSED", "ETIMEDOUT", "EPERM"].includes(code)) return NextResponse.json({ error: "database_unavailable" }, { status: 503 });
    if (["42P01", "42703"].includes(code)) return NextResponse.json({ error: "migration_required" }, { status: 503 });
    return NextResponse.json({ error: "internal" }, { status: 500 });
  }
}
