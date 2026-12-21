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
          Public pages show tool names and categories only. Account, request,
          and loan details are available only to the people involved or to
          administrators.
        </p>
        <h2 className="mt-10 font-display text-xl font-medium text-text-strong">
          What we keep
        </h2>
        <ul className="mt-3 list-disc space-y-2 pl-6 text-base leading-7 text-text-muted">
          <li>Your name and email from your sign-in, used to run the service and send request and reminder emails.</li>
          <li>Your listings, requests and loans, for as long as your account exists.</li>
          <li>Delivery records for notifications, deleted after 90 days.</li>
          <li>An audit log of administrative actions, identifiers only, deleted after one year.</li>
        </ul>
        <p className="mt-6 text-base leading-7 text-text-muted">
          Emails are sent through an automation service that receives only the
          recipient address, the tool name and the dates it needs for one
          message. This is a demonstration project; a production service would
          publish a full policy reviewed by counsel.
        </p>
      </div>
    </PublicShell>
  );
}
