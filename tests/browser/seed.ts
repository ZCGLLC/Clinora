import { readdirSync, readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import bcrypt from "bcryptjs";
import { createDemoSeed } from "@/data/demo-seed";

async function main() {
  const [dir, password] = process.argv.slice(2);
  const db = new PGlite(dir);
  await db.exec("create table if not exists schema_migrations (name text primary key)");
  for (const file of readdirSync("migrations").filter((name) => name.endsWith(".sql")).sort()) {
    await db.exec(readFileSync(`migrations/${file}`, "utf8"));
    await db.query("insert into schema_migrations (name) values ($1)", [file]);
  }
  const store = createDemoSeed();
  const hash = bcrypt.hashSync(password, 4);
  for (const user of store.users) {
    if (user.roles.includes("admin")) continue;
    user.passwordHash = hash;
    if (["user-clinic-1", "user-prac-1", "user-prac-5"].includes(user.id)) user.isDemo = false;
  }
  store.bookings = [];
  store.applications = store.applications.filter((item) => item.practitionerId !== "prac-1");
  await db.query("insert into demo_store (id, payload, updated_at) values ('current', $1::jsonb, now())", [JSON.stringify(store)]);
  await db.close();
  console.log(JSON.stringify({ stranger: store.users.find((user) => user.id === "user-prac-5")!.email }));
}

void main();
