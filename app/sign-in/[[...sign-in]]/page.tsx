import { SignIn } from "@clerk/nextjs";
import { PublicShell } from "@/components/layout/public-shell";
import { configuredClerkKey } from "@/lib/utils";

export default function SignInPage() {
  const configured = Boolean(configuredClerkKey());
  return (
    <PublicShell>
      <main className="mx-auto flex max-w-6xl justify-center px-4 py-16">
        {configured ? (
          <SignIn routing="path" path="/sign-in" signUpUrl="/sign-up" />
        ) : (
          <div className="max-w-lg">
            <h1 className="text-[22px] leading-[30px]">Sign in needs Clerk</h1>
            <p className="mt-3 text-sm leading-6 text-text-muted">
              Add Clerk keys from `.env.example` to enable sign in. The rest of
              the authentication flow is already wired.
            </p>
          </div>
        )}
      </main>
    </PublicShell>
  );
}
