import { auth, signIn } from "@/lib/auth";
import { redirect } from "next/navigation";
import { VillageHero } from "@/components/ui/VillageHero";

const devLoginEnabled = process.env.AUTH_DEV_LOGIN === "true";

async function devSignIn(formData: FormData) {
  "use server";
  const email = formData.get("email") as string;
  await signIn("credentials", { email, redirectTo: "/profile/complete" });
}

async function googleSignIn() {
  "use server";
  await signIn("google", { redirectTo: "/profile/complete" });
}

export default async function LoginPage() {
  const session = await auth();
  if (session?.user) redirect("/");

  return (
    <>
      <VillageHero
        variant="village"
        eyebrow="MEMBER SIGN IN"
        title="Welcome back"
        titleTe="స్వాగతం"
        subtitle="Sign in to register for Sankranthi, receive notifications, and access member tools."
        crumbs={[{ label: "Home", href: "/" }, { label: "Sign in" }]}
      />
      <div className="card card-pad mx-auto max-w-md">
        {process.env.AUTH_GOOGLE_ID ? (
          <form action={googleSignIn}>
            <button type="submit" className="btn-secondary w-full">
              Continue with Google
            </button>
          </form>
        ) : null}

        {devLoginEnabled ? (
          <div className={`space-y-2 ${process.env.AUTH_GOOGLE_ID ? "mt-6 border-t border-village-cream-dark pt-6" : ""}`}>
            <p className="text-xs font-bold uppercase tracking-wide text-village-navy/45">Dev login</p>
            {[
              { email: "user@local.test", label: "Village member (USER)" },
              { email: "manager@local.test", label: "Manager" },
              { email: "admin@local.test", label: "Admin" },
            ].map((item) => (
              <form key={item.email} action={devSignIn}>
                <input type="hidden" name="email" value={item.email} />
                <button type="submit" className="btn-navy mb-2 w-full">
                  {item.label}
                </button>
              </form>
            ))}
          </div>
        ) : !process.env.AUTH_GOOGLE_ID ? (
          <p className="text-sm text-village-navy/70">
            Sign-in is not configured yet. Please contact organisers on the{" "}
            <a href="/contact" className="font-semibold text-village-gold hover:text-village-navy">
              Contact
            </a>{" "}
            page.
          </p>
        ) : null}
      </div>
    </>
  );
}