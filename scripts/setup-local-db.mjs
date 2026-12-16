import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { Client } from "pg";

const envPath = ".env";
const existingEnv = existsSync(envPath) ? readFileSync(envPath, "utf8") : "";
const existingDatabaseUrl = existingEnv.match(/^DATABASE_URL="([^"]+)"/m)?.[1];
const existingDatabasePassword = existingDatabaseUrl
  ? decodeURIComponent(new URL(existingDatabaseUrl).password)
  : null;
const databasePassword = existingDatabasePassword ?? randomBytes(24).toString("base64url");
const adminPassword = randomBytes(18).toString("base64url");
const adminEmail = process.env.ADMIN_EMAIL ?? "edisneyrafaelr@gmail.com";
const databaseUrl = `postgresql://postgres:${databasePassword}@127.0.0.1:5432/glowkids?schema=public`;

const nextEnv = existingEnv
  .split(/\r?\n/)
  .filter((line) => !/^(DATABASE_URL|ADMIN_EMAIL|ADMIN_PASSWORD|NEXT_PUBLIC_SITE_URL)=/.test(line))
  .filter(Boolean)
  .concat([
    `DATABASE_URL="${databaseUrl}"`,
    `ADMIN_EMAIL="${adminEmail}"`,
    `NEXT_PUBLIC_SITE_URL="http://localhost:3000"`,
  ])
  .join("\n");

writeFileSync(envPath, `${nextEnv}\n`, "utf8");

const client = new Client({
  host: "127.0.0.1",
  port: 5432,
  user: "postgres",
  password: existingDatabasePassword ?? process.env.LOCAL_POSTGRES_PASSWORD ?? "glowkids-local",
  database: "postgres",
});

await client.connect();
await client.query(`ALTER ROLE postgres WITH PASSWORD '${databasePassword}'`);
const database = await client.query("SELECT 1 FROM pg_database WHERE datname = 'glowkids'");
if (database.rowCount === 0) {
  await client.query('CREATE DATABASE "glowkids"');
}
await client.end();

const command = process.platform === "win32"
  ? (file, args, options) => execFileSync(process.env.ComSpec, ["/d", "/s", "/c", `${file} ${args.join(" ")}`], options)
  : (file, args, options) => execFileSync(file, args, options);

command("npx", ["prisma", "migrate", "deploy"], {
  stdio: "inherit",
  env: { ...process.env, DATABASE_URL: databaseUrl },
});

command("npm", ["run", "db:seed"], {
  stdio: "inherit",
  env: {
    ...process.env,
    DATABASE_URL: databaseUrl,
    ADMIN_EMAIL: adminEmail,
    ADMIN_PASSWORD: adminPassword,
  },
});

console.log("");
console.log("Configuración local completada.");
console.log(`Usuario: ${adminEmail}`);
console.log(`Contraseña temporal: ${adminPassword}`);
console.log("Cambia esta contraseña inmediatamente después del primer ingreso.");
