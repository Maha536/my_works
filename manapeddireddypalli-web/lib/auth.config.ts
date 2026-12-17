import type { NextAuthConfig } from "next-auth";
import type { Role } from "@prisma/client";

function staffRole(role: Role | undefined): boolean {
  return role === "MANAGER" || role === "ADMIN";
}

/**
 * Edge-safe auth config (no Prisma). Used by middleware only.
 */
export const authConfig = {
  pages: {
    signIn: "/login",
  },
  providers: [],
  callbacks: {
    authorized({ auth, request }) {
      if (!request.nextUrl.pathname.startsWith("/admin")) return true;
      if (!auth?.user) return false;
      return staffRole(auth.user.role);
    },
    session({ session, token }) {
      if (session.user && token.sub) {
        session.user.id = token.sub;
        session.user.role = token.role as Role;
        session.user.phone = typeof token.phone === "string" ? token.phone : null;
        session.user.nickname = typeof token.nickname === "string" ? token.nickname : null;
        session.user.profileComplete = token.profileComplete === true;
      }
      return session;
    },
  },
  session: { strategy: "jwt" },
} satisfies NextAuthConfig;