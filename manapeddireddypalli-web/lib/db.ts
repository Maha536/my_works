import { PrismaClient } from "@prisma/client";

const PRISMA_SYMBOL = Symbol.for("manapeddireddypalli.prisma.v6");

type GlobalWithPrisma = typeof globalThis & {
  [PRISMA_SYMBOL]?: PrismaClient;
  prisma?: PrismaClient;
};

const globalStore = globalThis as GlobalWithPrisma;

function createPrismaClient(): PrismaClient {
  const client = new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });
  if (typeof client.panchayatProfile?.upsert !== "function") {
    throw new Error(
      "Prisma Client is out of date. Stop the dev server, run: npm run db:generate — then: npm run dev:clean",
    );
  }
  return client;
}

function getPrismaClient(): PrismaClient {
  const cached = globalStore[PRISMA_SYMBOL];
  if (cached && typeof cached.panchayatProfile?.upsert === "function") {
    return cached;
  }

  if (cached) {
    void cached.$disconnect().catch(() => {});
    delete globalStore[PRISMA_SYMBOL];
  }

  // Drop legacy singleton from older db.ts (wrong model set after schema change).
  const legacy = globalStore.prisma;
  if (legacy) {
    void legacy.$disconnect().catch(() => {});
    delete globalStore.prisma;
  }

  const client = createPrismaClient();
  if (process.env.NODE_ENV !== "production") {
    globalStore[PRISMA_SYMBOL] = client;
  }
  return client;
}

export const prisma = getPrismaClient();