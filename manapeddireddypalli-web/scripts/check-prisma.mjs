import { PrismaClient } from "@prisma/client";

const p = new PrismaClient();
const ok =
  typeof p.panchayatProfile?.upsert === "function" &&
  typeof p.panchayatOfficeImage?.findMany === "function" &&
  typeof p.panchayatOfficeMember?.findMany === "function" &&
  typeof p.localOfficial?.findMany === "function" &&
  typeof p.nearbyPlace?.findMany === "function";
console.log(ok ? "OK: Panchayat models present" : "MISSING: run prisma generate");
process.exit(ok ? 0 : 1);