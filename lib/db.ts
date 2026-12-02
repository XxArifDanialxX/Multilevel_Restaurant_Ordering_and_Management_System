import { Pool, type PoolConfig } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "@/db/schema";

type CloudflareDbEnv = {
  HYPERDRIVE?: { connectionString: string };
  DATABASE_URL?: string;
};

type CloudflareContext = {
  env?: CloudflareDbEnv;
};

const cfContextSymbol = Symbol.for("__cloudflare-context__");
const requestPools = new WeakMap<CloudflareContext, Pool>();

function getCloudflareContext(): CloudflareContext | undefined {
  return (globalThis as Record<PropertyKey, unknown>)[cfContextSymbol] as
    | CloudflareContext
    | undefined;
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
 * HMR-safe connection pool for Node/Docker; one request-scoped pool per HTTP
 * invocation on Cloudflare Workers so multi-query routes share one socket
 * without leaking connections across isolated requests.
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
  const cfCtx = getCloudflareContext();
  if (!cfCtx?.env) {
    return getNodePool();
  }

  const existing = requestPools.get(cfCtx);
  if (existing) {
    return existing;
  }

  const hyperdriveUrl = cfCtx.env.HYPERDRIVE?.connectionString;
  const connectionString =
    hyperdriveUrl ?? cfCtx.env.DATABASE_URL ?? process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL or HYPERDRIVE binding is missing");
  }

  // Hyperdrive terminates TLS to Supabase itself; direct Supabase URLs need TLS.
  // Keep max <= 5 to stay within Cloudflare Workers' 6-socket per-request cap.
  const workerPoolDefaults: Omit<PoolConfig, "connectionString"> = {
    max: 5,
    connectionTimeoutMillis: 8_000,
    query_timeout: 8_000,
    idleTimeoutMillis: 5_000,
    allowExitOnIdle: true,
  };

  const requestPool = new Pool(
    hyperdriveUrl
      ? { connectionString: hyperdriveUrl, ...workerPoolDefaults }
      : pgPoolOptions(connectionString, workerPoolDefaults),
  );
  requestPools.set(cfCtx, requestPool);
  return requestPool;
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
