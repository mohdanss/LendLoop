import { SignUp } from "@clerk/nextjs";
import { AuthFrame } from "@/components/layout/auth-frame";
import { PublicShell } from "@/components/layout/public-shell";
import { configuredClerkKey } from "@/lib/utils";

export default function SignUpPage() {
  const configured = Boolean(configuredClerkKey());
  return (
    <PublicShell>
      <AuthFrame heading="Join the loop. Lend a little, borrow a lot.">
        {configured ? (
          <SignUp routing="path" path="/sign-up" signInUrl="/sign-in" />
        ) : (
          <div className="card card-b max-w-lg">
            <h1 className="text-2xl">Sign up needs Clerk</h1>
            <p className="mt-3 text-sm leading-6 text-text-muted">
              Add Clerk keys from <code>.env.example</code> to enable account creation.
            </p>
          </div>
        )}
      </AuthFrame>
    </PublicShell>
  );
}
