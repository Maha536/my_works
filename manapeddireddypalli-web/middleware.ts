import NextAuth from "next-auth";
import { authConfig } from "@/lib/auth.config";

/** Edge middleware — must not import Prisma (see lib/auth.config.ts). */
export default NextAuth(authConfig).auth;

export const config = {
  matcher: ["/admin/:path*"],
};