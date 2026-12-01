import { cookies } from "next/headers";
import { SESSION_COOKIE, type StaffRole } from "@/lib/constants";
import { signSession, verifySessionToken, type SessionPayload } from "@/lib/session";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/lib/db";
import { staff, staffPermissions } from "@/db/schema";

export { signSession, verifySessionToken };
export type { SessionPayload };

/** Read the session from the request cookie (route handlers / server components). */
export async function getSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = await verifySessionToken(token);
  if (!session) return null;
  const [person] = await db.select({ active: staff.isActive, version: staff.sessionVersion }).from(staff).where(eq(staff.id, session.staffId)).limit(1);
  if (!person?.active || person.version !== session.version) return null;
  const [permission] = await db.select({ hash: staffPermissions.pinHash, version: staffPermissions.sessionVersion }).from(staffPermissions).where(and(eq(staffPermissions.staffId, session.staffId), eq(staffPermissions.system, session.role), isNull(staffPermissions.revokedAt))).limit(1);
  return permission?.hash && permission.version === session.permissionVersion ? session : null;
}

export type RequireRoleResult =
  | { ok: true; session: SessionPayload }
  | { ok: false; status: 401 | 403 };

/**
 * Guard for staff API handlers (defense-in-depth behind proxy.ts).
 * 401 = no/invalid session · 403 = valid session, wrong role.
 */
export async function requireRole(role: StaffRole): Promise<RequireRoleResult> {
  const session = await getSession();
  if (!session) return { ok: false, status: 401 };
  if (session.role !== role) return { ok: false, status: 403 };
  return { ok: true, session };
}

/** Guard accepting either staff role (e.g. order list endpoint). */
export async function requireAnyStaff(): Promise<RequireRoleResult> {
  const session = await getSession();
  if (!session) return { ok: false, status: 401 };
  return { ok: true, session };
}
