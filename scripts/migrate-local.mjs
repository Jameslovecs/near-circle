import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { execFileSync } from "node:child_process";
const built = JSON.parse(readFileSync("dist/server/wrangler.json", "utf8"));
const binding = built.d1_databases?.find((b) => b.binding === "DB");
if (!binding)
  throw new Error("Run npm run build first with the DB binding enabled.");
mkdirSync(".sites-runtime", { recursive: true });
const path = resolve(".sites-runtime/migrations.config.json");
writeFileSync(
  path,
  JSON.stringify({
    name: "near-local-migrations",
    compatibility_date: built.compatibility_date,
    d1_databases: [{ ...binding, migrations_dir: resolve("drizzle") }],
  }),
);
execFileSync(
  process.execPath,
  [
    "--import",
    "./scripts/sites-env.mjs",
    "./node_modules/wrangler/bin/wrangler.js",
    "d1",
    "migrations",
    "apply",
    "DB",
    "--local",
    "--config",
    path,
    "--persist-to",
    resolve(process.env.NEAR_LOCAL_STATE || ".wrangler/state"),
  ],
  { stdio: "inherit" },
);
