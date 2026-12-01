import bcrypt from "bcryptjs";
import { Pool } from "pg";
import { z } from "zod";
import { pgPoolOptions } from "../lib/db";

async function main() {
  const email = process.env.OWNER_EMAIL?.trim().toLowerCase();
  const password = process.env.OWNER_PASSWORD;
  if (!email || !z.email().safeParse(email).success || !password || password.length < 12) {
    throw new Error("Set a valid OWNER_EMAIL and OWNER_PASSWORD (at least 12 characters) for this one-time command.");
  }
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL missing");

  const pool = new Pool(pgPoolOptions(process.env.DATABASE_URL));
  try {
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query("SELECT pg_advisory_xact_lock(86420518)");
      const existing = await client.query("SELECT id FROM owners LIMIT 1");
      if (existing.rowCount) throw new Error("An owner already exists; no public or repeat bootstrap is allowed.");
      await client.query("INSERT INTO owners(email, password_hash) VALUES($1, $2)", [email, await bcrypt.hash(password, 12)]);
      await client.query("COMMIT");
      process.stdout.write("Owner created. Remove OWNER_PASSWORD from the environment.\n");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  } finally {
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
