import dotenv from "dotenv";
import path from "node:path";

const cwd = process.cwd();
const candidates = [
  path.resolve(cwd, ".env.local"),
  path.resolve(cwd, ".env"),
  path.resolve(cwd, "../../.env.local"),
  path.resolve(cwd, "../../.env"),
  path.resolve(cwd, "apps/api/.env.local"),
  path.resolve(cwd, "apps/api/.env")
];

for (const envPath of Array.from(new Set(candidates))) {
  dotenv.config({ path: envPath, override: false });
}
