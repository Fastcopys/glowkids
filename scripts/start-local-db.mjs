import EmbeddedPostgres from "embedded-postgres";
import { existsSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";

const databaseDir = resolve(".embedded-postgres");
if (!existsSync(databaseDir)) {
  mkdirSync(databaseDir, { recursive: true });
}

const postgres = new EmbeddedPostgres({
  databaseDir,
  user: "postgres",
  password: process.env.LOCAL_POSTGRES_PASSWORD ?? "glowkids-local",
  port: Number(process.env.LOCAL_POSTGRES_PORT ?? 5432),
  persistent: true,
  autoRehydrateSymlinks: true,
});

if (!existsSync(resolve(databaseDir, "PG_VERSION"))) {
  await postgres.initialise();
}
await postgres.start();

console.log(`PostgreSQL local disponible en 127.0.0.1:${process.env.LOCAL_POSTGRES_PORT ?? 5432}`);

const keepAlive = setInterval(() => {}, 60_000);
process.on("SIGINT", async () => {
  clearInterval(keepAlive);
  await postgres.stop();
  process.exit(0);
});
process.on("SIGTERM", async () => {
  clearInterval(keepAlive);
  await postgres.stop();
  process.exit(0);
});
