import { join } from "node:path";
import { createApp } from "./app";
import { connectDb, migrate } from "./db";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error(
    "DATABASE_URL is not set. Create a free Neon Postgres database and set " +
      "DATABASE_URL to its connection string (see DEPLOY.md).",
  );
  process.exit(1);
}

const port = Number(process.env.PORT ?? 3000);
const clientDistDir = join(import.meta.dir, "../../client/dist");

const { db } = connectDb(databaseUrl);
await migrate(db);
console.log("Database ready (schema checked).");

const server = Bun.serve({
  port,
  hostname: "0.0.0.0",
  fetch: createApp(db, clientDistDir),
});

console.log(`CyberShield Academy listening on http://0.0.0.0:${server.port}`);
