import Link from "next/link";
import { PublicShell } from "@/components/layout/public-shell";
import { PublicToolsPreview } from "@/components/tools/public-preview";
import { Button } from "@/components/ui/button";

export default function HomePage() {
  return (
    <PublicShell>
      <main>
        <section className="mx-auto grid max-w-6xl gap-10 px-4 py-16 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div>
            <p className="text-sm font-semibold text-copper">
              Neighborhood tool sharing
            </p>
            <h1 className="mt-3 font-display text-5xl leading-tight text-ink md:text-6xl">
              Borrow what you need. Lend what you don&apos;t.
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-8 text-ink-soft">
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
          <aside className="rounded-[16px] border border-line bg-pine p-6 text-white shadow-[var(--shadow)]">
            <p className="text-sm text-sage">This week on the block</p>
            <h2 className="mt-2 font-display text-3xl">A shared shed, not a store</h2>
            <ul className="mt-6 space-y-4 text-sm leading-6">
              <li>Find a tool without buying another one.</li>
              <li>Ask for the dates you need and wait for a clear yes or no.</li>
              <li>Return it, and the next neighbor can borrow it.</li>
            </ul>
          </aside>
        </section>

        <section id="how-it-works" className="border-y border-line bg-paper-raised">
          <div className="mx-auto max-w-6xl px-4 py-16">
            <h2 className="font-display text-3xl">How it works</h2>
            <ol className="mt-8 grid gap-6 md:grid-cols-3">
              {[
                ["Find a tool", "Browse what neighbors are willing to lend."],
                ["Request to borrow it", "Pick the dates and send a request."],
                ["Pick it up and return it", "Use it, bring it back, close the loop."],
              ].map(([title, copy], index) => (
                <li key={title} className="rounded-[16px] border border-line p-5">
                  <p className="text-sm font-semibold text-copper">Step {index + 1}</p>
                  <h3 className="mt-2 font-display text-2xl">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-ink-soft">{copy}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <PublicToolsPreview />

        <section className="mx-auto max-w-6xl px-4 pb-16">
          <div className="rounded-[16px] bg-sage px-6 py-10 md:px-10">
            <h2 className="font-display text-3xl">Share more, buy less</h2>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-ink-soft">
              Most tools are used for a few hours a year. LendLoop keeps useful
              things moving between neighbors, cuts duplicate purchases, and
              makes it easier to ask for help without making it awkward.
            </p>
          </div>
        </section>
      </main>
    </PublicShell>
  );
}
