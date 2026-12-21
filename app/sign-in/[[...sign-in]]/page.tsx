import { SignIn } from "@clerk/nextjs";
import { AuthFrame } from "@/components/layout/auth-frame";
import { PublicShell } from "@/components/layout/public-shell";
import { configuredClerkKey } from "@/lib/utils";

export default function SignInPage() {
  const configured = Boolean(configuredClerkKey());
  return (
    <PublicShell>
      <AuthFrame heading="Welcome back to your neighborhood shed.">
        {configured ? (
          <SignIn routing="path" path="/sign-in" signUpUrl="/sign-up" />
        ) : (
          <div className="card card-b max-w-lg">
            <h1 className="text-2xl">Sign in needs Clerk</h1>
            <p className="mt-3 text-sm leading-6 text-text-muted">
              Add Clerk keys from <code>.env.example</code> to enable sign in.
              The rest of the authentication flow is already wired.
            </p>
          </div>
        )}
      </AuthFrame>
    </PublicShell>
  );
}
