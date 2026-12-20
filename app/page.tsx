import type { Metadata } from "next";
import Link from "next/link";
import { PublicShell } from "@/components/layout/public-shell";
import { PublicToolsPreview } from "@/components/tools/public-preview";
import { Button } from "@/components/ui/button";
import { pageMetadata } from "@/lib/seo";
import { DEFAULT_DESCRIPTION, SITE_NAME, SITE_TAGLINE } from "@/lib/site";

export const metadata: Metadata = {
  ...pageMetadata({
    title: SITE_NAME,
    description: DEFAULT_DESCRIPTION,
    path: "/",
  }),
  title: { absolute: `${SITE_NAME} — ${SITE_TAGLINE}` },
};

export default function HomePage() {
  return (
    <PublicShell>
      <main>
        <section className="mx-auto grid max-w-[1100px] gap-8 px-4 py-16 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div>
            <p className="eyebrow">Neighborhood tool sharing</p>
            <h1 className="mt-3 text-[44px] leading-[1.15]">
              Borrow what you need. Lend what you don&apos;t.
            </h1>
            <p className="mt-4 max-w-xl text-[17px] leading-7 text-text-muted">
              LendLoop helps neighbors share drills, tents, mixers, and the other
              tools that usually sit unused in a garage.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/browse">
                <Button>Explore available tools</Button>
              </Link>
              <Link href="/sign-up">
                <Button variant="secondary">Start lending</Button>
              </Link>
            </div>
          </div>
          <aside className="card">
            <div className="card-b">
              <p className="eyebrow">This week on the block</p>
              <h2 className="mt-2 text-[22px] leading-[30px]">A shared shed, not a store</h2>
              <ul className="mt-6 space-y-4 text-sm leading-6 text-text">
                <li>Find a tool without buying another one.</li>
                <li>Ask for the dates you need and wait for a clear yes or no.</li>
                <li>Return it, and the next neighbor can borrow it.</li>
              </ul>
            </div>
          </aside>
        </section>

        <section id="how-it-works" className="border-y border-border bg-surface">
          <div className="mx-auto max-w-[1100px] px-4 py-12">
            <h2 className="text-[28px] leading-9">How it works</h2>
            <ol className="mt-8 grid gap-4 md:grid-cols-3">
              {[
                ["Find a tool", "Browse what neighbors are willing to lend."],
                ["Request to borrow it", "Pick the dates and send a request."],
                ["Pick it up and return it", "Use it, bring it back, close the loop."],
              ].map(([title, copy], index) => (
                <li key={title} className="card">
                  <div className="card-b">
                    <p className="eyebrow">Step {index + 1}</p>
                    <h3 className="mt-2 text-[18px] leading-[26px]">{title}</h3>
                    <p className="mt-2 text-sm leading-6 text-text-muted">{copy}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <PublicToolsPreview />

        <section className="mx-auto max-w-[1100px] px-4 pb-16">
          <div className="card">
            <div className="card-b">
              <h2 className="text-[28px] leading-9">Share more, buy less</h2>
              <p className="mt-3 max-w-2xl text-sm leading-7 text-text-muted">
                Most tools are used for a few hours a year. LendLoop keeps useful
                things moving between neighbors, cuts duplicate purchases, and
                makes it easier to ask for help without making it awkward.
              </p>
            </div>
          </div>
        </section>
      </main>
    </PublicShell>
  );
}
