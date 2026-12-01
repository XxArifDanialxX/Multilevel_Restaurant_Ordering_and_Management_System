import { NextResponse, type NextRequest } from "next/server";
import { verifySessionToken } from "@/lib/session";
import { SESSION_COOKIE } from "@/lib/constants";

/**
 * Page guard for /cashier and /kitchen (Next 16 proxy — runs on Node.js).
 * Verifies the JWT only (no DB) — API handlers re-check via requireRole().
 *
 * Redirect policy:
 * - not logged in        → that section's /login
 * - wrong role           → that section's /login (enter the correct PIN there)
 * - login routes stay accessible so a revoked or rotated PIN can be replaced
 */
export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const isKitchen = pathname.startsWith("/kitchen");
  const section = isKitchen ? "kitchen" : "cashier";
  const isLogin = pathname === `/${section}/login`;

  const token = req.cookies.get(SESSION_COOKIE)?.value;
  const session = token ? await verifySessionToken(token) : null;

  if (isLogin) {
    return NextResponse.next();
  }

  if (!session) {
    return NextResponse.redirect(new URL(`/${section}/login`, req.url));
  }

  // Wrong role: never expose the other dashboard — send to this section's
  // login so the user can sign in with a matching PIN.
  if (session.role !== section) {
    return NextResponse.redirect(new URL(`/${section}/login`, req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/cashier/:path*", "/kitchen/:path*"],
};
