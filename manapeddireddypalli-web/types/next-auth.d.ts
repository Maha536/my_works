import type { Role } from "@prisma/client";
import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role?: Role;
      phone?: string | null;
      nickname?: string | null;
      profileComplete?: boolean;
    } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    role?: Role;
    phone?: string | null;
    nickname?: string | null;
    profileComplete?: boolean;
  }
}