import "dotenv/config";
import EmbeddedPostgres from "embedded-postgres";
import { mkdir } from "node:fs/promises";
const url = new URL(process.env.DATABASE_URL!);
if (!["localhost", "127.0.0.1"].includes(url.hostname))
  throw Error("db:local requires a localhost database URL");
await mkdir(".local", { recursive: true });
const pg = new EmbeddedPostgres({
  databaseDir: ".local/postgres",
  user: url.username,
  password: url.password,
  port: Number(url.port),
  persistent: true,
  initdbFlags: ["--locale=C", "--encoding=UTF8"],
  onLog: () => {},
  onError: console.error,
});
await pg.initialise();
await pg.start();
try {
  await pg.createDatabase(url.pathname.slice(1));
} catch (error) {
  if (!String(error).includes("already exists")) throw error;
}
console.log("Local PostgreSQL is ready on port " + url.port);
let stopping = false;
async function stop() {
  if (stopping) return;
  stopping = true;
  await pg.stop();
  process.exit(0);
}
process.on("SIGINT", stop);
process.on("SIGTERM", stop);