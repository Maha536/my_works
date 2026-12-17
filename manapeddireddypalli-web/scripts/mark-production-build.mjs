import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const nextDir = join(process.cwd(), ".next");
mkdirSync(nextDir, { recursive: true });
writeFileSync(join(nextDir, ".production-build"), `${new Date().toISOString()}\n`);