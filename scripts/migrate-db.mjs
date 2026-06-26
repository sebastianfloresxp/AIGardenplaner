import dotenv from "dotenv";
import fs from "node:fs/promises";
import path from "node:path";
import pg from "pg";

const cwd = process.cwd();
for (const envPath of [
  path.resolve(cwd, ".env.local"),
  path.resolve(cwd, ".env"),
  path.resolve(cwd, "apps/api/.env.local"),
  path.resolve(cwd, "apps/api/.env")
]) {
  dotenv.config({ path: envPath, override: false });
}

if (!process.env.DATABASE_URL) {
  console.error("Missing DATABASE_URL.");
  process.exit(1);
}

const schemaPath = path.resolve(cwd, "db/schema.sql");
const schema = await fs.readFile(schemaPath, "utf8");
const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.PGSSLMODE === "require" ? { rejectUnauthorized: false } : undefined
});

try {
  await pool.query(schema);
  console.log("Database schema applied.");
} finally {
  await pool.end();
}
