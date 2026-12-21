import { PublicShell } from "@/components/layout/public-shell";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Terms",
  description:
    "LendLoop terms for a demonstration neighborhood tool-sharing product. Borrowers and lenders remain responsible for shared tools.",
  path: "/terms",
});

export default function TermsPage() {
  return (
    <PublicShell>
      <div className="container max-w-3xl py-14 md:py-20">
        <p className="eyebrow mb-3">Legal</p>
        <h1 className="page-title !text-[40px]">Terms</h1>
        <p className="mt-4 text-base leading-7 text-text-muted">
          This is a placeholder terms page. LendLoop is a demonstration product
          for neighborhood tool sharing. Borrowers and lenders remain
          responsible for the condition and return of shared tools.
        </p>
      </div>
    </PublicShell>
  );
}
