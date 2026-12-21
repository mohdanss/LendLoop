import { PublicShell } from "@/components/layout/public-shell";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Privacy",
  description:
    "LendLoop public pages show tool names and categories only. Account, request, and loan details stay with the people involved.",
  path: "/privacy",
});

export default function PrivacyPage() {
  return (
    <PublicShell>
      <div className="container max-w-3xl py-14 md:py-20">
        <p className="eyebrow mb-3">Legal</p>
        <h1 className="page-title !text-[40px]">Privacy</h1>
        <p className="mt-4 text-base leading-7 text-text-muted">
          This is a placeholder privacy page for the take-home assignment.
          Public pages show tool names and categories only. Account, request,
          and loan details are available only to the people involved or to
          administrators.
        </p>
      </div>
    </PublicShell>
  );
}
