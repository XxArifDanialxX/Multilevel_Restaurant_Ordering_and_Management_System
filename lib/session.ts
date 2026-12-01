import { SignJWT, jwtVerify } from "jose";
import {
  SESSION_MAX_AGE_SECONDS,
  type StaffRole,
} from "@/lib/constants";

export type SessionPayload = {
  staffId: number;
  name: string;
  role: StaffRole;
  version: number;
  permissionVersion: number;
};

function getSecret(): Uint8Array {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("SESSION_SECRET is missing (.env.local)");
  return new TextEncoder().encode(secret);
}

/** Create a signed session token (HS256 JWT, 12 h expiry). */
export async function signSession(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setAudience("staff")
    .setIssuedAt()
    .setExpirationTime(Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SECONDS)
    .sign(getSecret());
}

/**
 * Verify a token string — pure JWT check, no DB and no next/headers.
 * Safe to call from proxy.ts.
 */
export async function verifySessionToken(
  token: string,
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret(), { audience: "staff" });
    if (
      typeof payload.staffId !== "number" ||
      typeof payload.name !== "string" ||
      typeof payload.version !== "number" ||
      typeof payload.permissionVersion !== "number" ||
      (payload.role !== "cashier" && payload.role !== "kitchen")
    ) {
      return null;
    }
    return {
      staffId: payload.staffId,
      name: payload.name,
      role: payload.role,
      version: payload.version,
      permissionVersion: payload.permissionVersion,
    };
  } catch {
    return null;
  }
}
