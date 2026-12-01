import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { owners } from "@/db/schema";

export const OWNER_COOKIE = "dayana_owner_session";
const maxAge = 60 * 60 * 8;

export function isOwnerSameOriginRequest(req: Request): boolean {
  const fetchSite = req.headers.get("sec-fetch-site");
  if (fetchSite && fetchSite !== "same-origin") return false;

  const origin = req.headers.get("origin");
  if (!origin) return fetchSite === "same-origin";

  let parsedOrigin: URL;
  try {
    parsedOrigin = new URL(origin);
  } catch {
    return false;
  }
  if (!["http:", "https:"].includes(parsedOrigin.protocol) || parsedOrigin.origin !== origin) return false;

  const protocol = req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() || new URL(req.url).protocol.slice(0, -1);
  const hosts = [req.headers.get("host"), req.headers.get("x-forwarded-host")?.split(",")[0]];
  if (hosts.some((host) => host && origin === `${protocol}://${host.trim()}`)) return true;

  // Docker or a reverse proxy may expose a public origin while Next sees an internal one.
  return fetchSite === "same-origin";
}

function secret() { const value = process.env.SESSION_SECRET; if (!value) throw new Error("SESSION_SECRET missing"); return new TextEncoder().encode(value); }
export async function signOwner(id: number, version: number) {
  return new SignJWT({ ownerId: id, version }).setProtectedHeader({ alg: "HS256" }).setAudience("owner").setIssuedAt().setExpirationTime(Math.floor(Date.now() / 1000) + maxAge).sign(secret());
}
export const ownerCookieOptions = { httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", path: "/", maxAge };
export async function getOwner() {
  const token = (await cookies()).get(OWNER_COOKIE)?.value;
  if (!token) return null;
  const signingSecret = secret();
  let ownerId: number;
  let version: number;
  try {
    const { payload } = await jwtVerify(token, signingSecret, { audience: "owner" });
    if (typeof payload.ownerId !== "number" || typeof payload.version !== "number") return null;
    ownerId = payload.ownerId;
    version = payload.version;
  } catch { return null; }
  const [owner] = await db.select({ id: owners.id, email: owners.email, version: owners.sessionVersion }).from(owners).where(eq(owners.id, ownerId)).limit(1);
  return owner?.version === version ? owner : null;
}
export async function requireOwner(req?: Request) {
  const owner = await getOwner();
  if (!owner) return { owner: null, status: 401 as const };
  if (req && req.method !== "GET" && !isOwnerSameOriginRequest(req)) return { owner: null, status: 403 as const };
  return { owner, status: 200 as const };
}
