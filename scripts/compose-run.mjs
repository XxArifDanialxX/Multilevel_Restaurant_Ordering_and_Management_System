import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { chmodSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { delimiter, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const mode = process.argv[2];
const dockerPath = (process.env.PATH ?? "")
  .split(delimiter)
  .filter((entry) => !/(^|[\\/])node_modules[\\/]\.bin$/.test(entry))
  .join(delimiter);
const dockerEnvironment = { ...process.env, PATH: dockerPath };
delete dockerEnvironment.POSTGRES_PASSWORD;
delete dockerEnvironment.SESSION_SECRET;

if (mode !== "dev" && mode !== "start") {
  throw new Error("Choose dev or start.");
}

const docker = spawnSync("docker", ["compose", "version"], { cwd: root, env: dockerEnvironment, stdio: "ignore" });
if (docker.error || docker.status !== 0) {
  console.error("Docker Compose is unavailable. Start Docker Desktop and enable WSL integration for this distribution.");
  process.exit(1);
}

const envPath = join(root, ".env.docker");
let contents = existsSync(envPath) ? readFileSync(envPath, "utf8") : "";

for (const [key, bytes] of [["POSTGRES_PASSWORD", 24], ["SESSION_SECRET", 32]]) {
  const line = new RegExp(`^${key}=([^\r\n]*)`, "m");
  const match = contents.match(line);
  if (match?.[1].trim()) continue;
  const value = `${key}=${randomBytes(bytes).toString("hex")}`;
  contents = match ? contents.replace(line, value) : `${contents.trimEnd()}\n${value}\n`;
}

writeFileSync(envPath, contents.trimStart(), { mode: 0o600 });
chmodSync(envPath, 0o600);

const args = ["compose", "--env-file", ".env.docker", "-f", "compose.yaml"];
if (mode === "dev") args.push("-f", "compose.dev.yaml");
args.push("up", "--build");
if (mode === "start") args.push("-d");
args.push("web");

const result = spawnSync("docker", args, { cwd: root, env: dockerEnvironment, stdio: "inherit" });
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
