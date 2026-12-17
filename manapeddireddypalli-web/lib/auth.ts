import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import Credentials from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/db";
import { authConfig } from "@/lib/auth.config";
import type { Role } from "@prisma/client";

/** Never enable dev credentials in production unless explicitly overridden (not recommended). */
const devLoginEnabled =
  process.env.AUTH_DEV_LOGIN === "true" && process.env.NODE_ENV !== "production";

const devUsers: { email: string; role: Role; nickname: string }[] = [
  { email: "user@local.test", role: "USER", nickname: "Test User" },
  { email: "manager@local.test", role: "MANAGER", nickname: "Test Manager" },
  { email: "admin@local.test", role: "ADMIN", nickname: "Test Admin" },
];

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  adapter: PrismaAdapter(prisma),
  providers: [
    ...(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET
      ? [
          Google({
            clientId: process.env.AUTH_GOOGLE_ID,
            clientSecret: process.env.AUTH_GOOGLE_SECRET,
          }),
        ]
      : []),
    ...(devLoginEnabled
      ? [
          Credentials({
            name: "Dev login",
            credentials: {
              email: { label: "Email", type: "text" },
            },
            async authorize(credentials) {
              const email = credentials?.email as string | undefined;
              const match = devUsers.find((u) => u.email === email);
              if (!match) return null;
              let user = await prisma.user.findUnique({ where: { email: match.email } });
              if (!user) {
                user = await prisma.user.create({
                  data: {
                    email: match.email,
                    name: match.nickname,
                    nickname: match.nickname,
                    phone: "9876543210",
                    profileCompleteAt: new Date(),
                    role: match.role,
                  },
                });
              } else if (user.role !== match.role) {
                user = await prisma.user.update({
                  where: { id: user.id },
                  data: { role: match.role },
                });
              }
              return {
                id: user.id,
                email: user.email,
                name: user.name,
                role: user.role,
              };
            },
          }),
        ]
      : []),
  ],
  callbacks: {
    ...authConfig.callbacks,
    async jwt({ token, user }) {
      if (user?.id) token.sub = user.id;
      if (user && "role" in user && user.role) {
        token.role = user.role as Role;
      }
      if (token.sub) {
        const dbUser = await prisma.user.findUnique({ where: { id: token.sub } });
        if (dbUser) {
          token.role = dbUser.role;
          token.phone = dbUser.phone;
          token.nickname = dbUser.nickname;
          token.profileComplete = Boolean(dbUser.profileCompleteAt);
        }
      }
      return token;
    },
    session: authConfig.callbacks.session,
  },
});

export function requireProfileComplete(profileComplete: boolean | undefined): boolean {
  return profileComplete === true;
}

export function canManageRegistrations(role: Role | undefined): boolean {
  return role === "MANAGER" || role === "ADMIN";
}

export function canEditAdminEntries(role: Role | undefined): boolean {
  return role === "ADMIN";
}