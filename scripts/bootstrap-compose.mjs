import { spawnSync } from "node:child_process";
import pg from "pg";

const { Client } = pg;
const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is missing.");

function run(command, args) {
  const result = spawnSync(command, args, { stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${command} failed with exit code ${result.status}.`);
}

async function query(sql, parameters = []) {
  const client = new Client({ connectionString });
  try {
    await client.connect();
    return await client.query(sql, parameters);
  } finally {
    await client.end();
  }
}

const baseTables = ["tables", "categories", "menu_items", "staff", "orders", "order_items"];
const existing = await query(
  "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_name = ANY($1::text[])",
  [baseTables],
);

if (existing.rowCount !== baseTables.length) {
  process.stdout.write("Preparing database schema...\n");
  run("./node_modules/.bin/drizzle-kit", ["push"]);
}

run(process.execPath, ["--import", "tsx", "scripts/migrate.ts"]);

const marker = "compose_initial_seed_v1";
const seeded = await query("SELECT 1 FROM schema_migrations WHERE name = $1", [marker]);
if (!seeded.rowCount) {
  run(process.execPath, ["--import", "tsx", "db/seed.ts"]);
  await query("INSERT INTO schema_migrations(name) VALUES ($1) ON CONFLICT DO NOTHING", [marker]);
}
