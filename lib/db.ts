import { Pool, type PoolConfig } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "@/db/schema";

type CloudflareDbEnv = {
  HYPERDRIVE?: { connectionString: string };
  DATABASE_URL?: string;
};

const cfContextSymbol = Symbol.for("__cloudflare-context__");

function getCloudflareEnv(): CloudflareDbEnv | undefined {
  const ctx = (globalThis as Record<PropertyKey, unknown>)[cfContextSymbol] as
    | { env?: CloudflareDbEnv }
    | undefined;
  return ctx?.env;
}

/** Enable TLS automatically for Supabase hosts when sslmode is not explicitly set. */
export function pgPoolOptions(
  connectionString: string,
  extra?: Omit<PoolConfig, "connectionString">,
): PoolConfig {
  let ssl: PoolConfig["ssl"];
  try {
    const parsed = new URL(connectionString);
    const isSupabase =
      parsed.hostname.endsWith(".supabase.co") ||
      parsed.hostname.endsWith(".supabase.com");
    if (isSupabase && !parsed.searchParams.has("sslmode")) {
      ssl = { rejectUnauthorized: false };
    }
  } catch {
    // Let pg report invalid connection strings directly.
  }
  return {
    connectionString,
    ...(ssl ? { ssl } : {}),
    ...extra,
  };
}

/**
 * HMR-safe connection pool for Node/Docker; per-operation single-use pool on
 * Cloudflare Workers so TCP sockets are never reused across isolated requests.
 */
const globalForDb = globalThis as unknown as { __pgPool?: Pool };

function getNodePool(): Pool {
  if (globalForDb.__pgPool) return globalForDb.__pgPool;
  const connectionString = process.env.DATABASE_URL;
  const instance = new Pool(
    connectionString
      ? pgPoolOptions(connectionString, { max: 10 })
      : { max: 10 },
  );
  globalForDb.__pgPool = instance;
  return instance;
}

function getPool(): Pool {
  const cfEnv = getCloudflareEnv();
  if (!cfEnv) {
    return getNodePool();
  }

  const hyperdriveUrl = cfEnv.HYPERDRIVE?.connectionString;
  const connectionString =
    hyperdriveUrl ?? cfEnv.DATABASE_URL ?? process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL or HYPERDRIVE binding is missing");
  }

  // Hyperdrive terminates TLS to Supabase itself; direct Supabase URLs need TLS.
  return new Pool(
    hyperdriveUrl
      ? { connectionString: hyperdriveUrl, max: 1, maxUses: 1 }
      : pgPoolOptions(connectionString, { max: 1, maxUses: 1 }),
  );
}

// Keep Pool.prototype on the proxy target so Drizzle recognizes it as a Pool in transactions.
export const pool: Pool = new Proxy(Object.create(Pool.prototype) as Pool, {
  get(_target, prop) {
    const active = getPool();
    const value = Reflect.get(active, prop, active);
    return typeof value === "function" ? value.bind(active) : value;
  },
});

export const db = drizzle(pool, { schema });
