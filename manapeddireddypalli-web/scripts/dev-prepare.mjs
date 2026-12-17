/**
 * Prevents "missing required error components" / ENOENT manifest loops on Windows
 * when .next is left half-built (e.g. build while dev runs, or Turbopack/webpack mix).
 */
import { existsSync, rmSync, statSync } from "node:fs";
import { join } from "node:path";
import { execSync } from "node:child_process";

const root = process.cwd();
const nextDir = join(root, ".next");
const schemaPath = join(root, "prisma", "schema.prisma");
const clientIndex = join(root, "node_modules", ".prisma", "client", "index.js");

try {
  if (existsSync(schemaPath) && existsSync(clientIndex)) {
    if (statSync(schemaPath).mtimeMs > statSync(clientIndex).mtimeMs) {
      console.log("[dev-prepare] Prisma schema newer than client — running prisma generate…");
      execSync("npx prisma generate", { cwd: root, stdio: "inherit" });
    }
  }
} catch (e) {
  console.warn("[dev-prepare] prisma generate skipped:", e?.message ?? e);
}

function clearNext(reason) {
  console.log(`[dev-prepare] ${reason} Clearing .next…`);
  rmSync(nextDir, { recursive: true, force: true });
}

if (!existsSync(nextDir)) {
  process.exit(0);
}

const prodMarker = join(nextDir, ".production-build");
const pageManifest = join(nextDir, "server", "app", "page", "app-build-manifest.json");
const pageDir = join(nextDir, "server", "app", "page");
const buildId = join(nextDir, "BUILD_ID");

if (existsSync(prodMarker)) {
  clearNext("Production build detected.");
  process.exit(0);
}

if (existsSync(pageDir) && !existsSync(pageManifest)) {
  clearNext("Incomplete App Router manifests.");
  process.exit(0);
}

if (existsSync(join(nextDir, "server")) && !existsSync(buildId)) {
  clearNext("Broken server output (no BUILD_ID).");
  process.exit(0);
}

const turboruntime = join(nextDir, "server", "chunks", "ssr", "[turbopack]_runtime.js");
const usingTurbo = process.env.npm_lifecycle_script?.includes("turbopack");
if (existsSync(turboruntime) && !usingTurbo) {
  clearNext("Turbopack cache with webpack dev.");
  process.exit(0);
}