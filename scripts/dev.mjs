import { execFileSync, spawn, spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { createConnection } from "node:net";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { parseEnv } from "node:util";
import nextEnv from "@next/env";

const windows = process.platform === "win32";
const localApi = "http://127.0.0.1:8000";
const env = { ...process.env };
const { FASTAPI_URL } = nextEnv.loadEnvConfig(process.cwd(), true).combinedEnv;
const children = new Set();

function listening(port) {
  return new Promise((resolve) => {
    const socket = createConnection(port, "127.0.0.1");
    socket.once("connect", () => { socket.destroy(); resolve(true); });
    socket.once("error", () => resolve(false));
  });
}

async function startProjectDatabase() {
  const data = "Backend/.local/pgdata";
  if (!existsSync(`${data}/PG_VERSION`) || await listening(55432)) return;

  // Only manage the existing project cluster. Keep Backend/.env out of Next.js.
  const url = env.DATABASE_URL || (existsSync("Backend/.env") &&
    parseEnv(readFileSync("Backend/.env", "utf8")).DATABASE_URL);
  if (!url || !URL.canParse(url)) return;
  const { hostname, port } = new URL(url);
  if (!["127.0.0.1", "localhost"].includes(hostname) || port !== "55432") return;

  const version = readFileSync(`${data}/PG_VERSION`, "utf8").trim();
  const pgCtl = windows && join(env.ProgramFiles, "PostgreSQL", version, "bin", "pg_ctl.exe");
  console.log("Starting CampusPulse PostgreSQL on 127.0.0.1:55432…");
  execFileSync(pgCtl && existsSync(pgCtl) ? pgCtl : "pg_ctl", [
    "-D", data, "-l", "Backend/.local/postgres.log", "-o", "-h 127.0.0.1 -p 55432", "-w", "start",
  ], { stdio: "inherit" });
}

// Stop only servers launched by this command. PostgreSQL runs independently.
function run(command, args, cwd) {
  const child = spawn(command, args, { cwd, env, stdio: "inherit" });
  children.add(child);
  child.once("exit", (code) => {
    children.delete(child);
    process.exit(code ?? 1);
  });
}

process.on("exit", () => {
  for (const child of children) {
    if (!child.pid) continue;
    if (windows && child.spawnfile === process.execPath) {
      // Next.js forks a server process on Windows.
      const result = spawnSync("taskkill", ["/pid", String(child.pid), "/t", "/f"], { stdio: "ignore" });
      if (result.status === 0) continue;
    }
    child.kill("SIGTERM");
  }
});
process.on("SIGINT", () => process.exit(130));
process.on("SIGTERM", () => process.exit(143));

async function ensureApi() {
  await startProjectDatabase();
  if (!await listening(8000)) {
    const python = windows ? ".venv/Scripts/python.exe" : ".venv/bin/python";
    if (!existsSync(join("Backend", python))) {
      throw new Error("Set up Backend/.venv as described in README.md or run npm run dev:web for Next.js alone.");
    }
    // A separate Uvicorn reloader can leave its worker listening after Ctrl+C on Windows.
    run(python, ["-m", "uvicorn", "main:app", "--host", "127.0.0.1", "--port", "8000"], "Backend");
  }

  const deadline = Date.now() + 30000;
  while (!await listening(8000)) {
    if (Date.now() >= deadline) throw new Error("FastAPI did not start on port 8000.");
    await delay(200);
  }
  const response = await fetch(`${localApi}/health`, { signal: AbortSignal.timeout(10000) });
  if (!response.ok || (await response.json()).status !== "ok") {
    throw new Error("CampusPulse API health check failed. Check PostgreSQL and DATABASE_URL in Backend/.env.");
  }
  console.log("CampusPulse API and database are ready.");
}

if (!FASTAPI_URL || FASTAPI_URL === localApi) await ensureApi();
run(process.execPath, [fileURLToPath(import.meta.resolve("next/dist/bin/next")), "dev", ...process.argv.slice(2)]);
