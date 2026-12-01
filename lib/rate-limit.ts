import { createHash } from "node:crypto";
import { pool } from "@/lib/db";

function hashKey(value: string) { return createHash("sha256").update(value).digest("hex"); }
function requestIp(req: Request) {
  return (
    req.headers.get("cf-connecting-ip")?.trim() ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown"
  );
}
function keys(scope: string, identity: string, req: Request) {
  return [hashKey(`${scope}:id:${identity.toLowerCase()}`), hashKey(`${scope}:ip:${requestIp(req)}`)];
}

/** Count each login before checking its secret, so concurrent guesses cannot bypass lockout. */
export async function reserveAttempt(scope: string, identity: string, req: Request): Promise<boolean> {
  for (const attemptKey of keys(scope, identity, req)) {
    const result = await pool.query<{ locked_until: Date | null }>(`INSERT INTO auth_attempts(key,count,window_start,locked_until) VALUES($1,1,now(),NULL)
      ON CONFLICT(key) DO UPDATE SET
        count=CASE WHEN auth_attempts.window_start <= now()-interval '15 minutes' THEN 1 ELSE auth_attempts.count+1 END,
        window_start=CASE WHEN auth_attempts.window_start <= now()-interval '15 minutes' THEN now() ELSE auth_attempts.window_start END,
        locked_until=CASE
          WHEN auth_attempts.locked_until > now() THEN auth_attempts.locked_until
          WHEN auth_attempts.window_start <= now()-interval '15 minutes' THEN NULL
          WHEN auth_attempts.count >= 5 THEN now()+interval '15 minutes'
          ELSE NULL END
      RETURNING locked_until`, [attemptKey]);
    if (result.rows[0].locked_until) return false;
  }
  return true;
}

export async function clearAttempts(scope: string, identity: string, req: Request) {
  await pool.query("DELETE FROM auth_attempts WHERE key = ANY($1::text[])", [keys(scope, identity, req)]);
}
