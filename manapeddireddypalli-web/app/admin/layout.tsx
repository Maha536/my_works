import { redirect } from "next/navigation";
import { auth, canManageRegistrations } from "@/lib/auth";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user) redirect("/login?callbackUrl=/admin");
  if (!canManageRegistrations(session.user.role)) redirect("/?admin=access");
  return <>{children}</>;
}