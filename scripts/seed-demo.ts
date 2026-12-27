import { createDemoSeed } from "../src/data/demo-seed";
import { PGlite } from "@electric-sql/pglite";

async function main() {
  const db = new PGlite(".pglite");
  await db.exec("create table if not exists demo_store (id text primary key, payload jsonb not null, updated_at timestamptz not null default now())");
  const existing = await db.query("select id from demo_store where id = $1", ["current"]);
  if (existing.rows.length === 0) {
    await db.query("insert into demo_store (id, payload, updated_at) values ($1, $2::jsonb, now())", ["current", JSON.stringify(createDemoSeed())]);
    console.log("Seeded the local demonstration store.");
  } else {
    console.log("Local demonstration store already exists. No records were reset.");
  }
  await db.close();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
