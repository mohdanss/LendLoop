import {
  ArrowRight,
  BellRinging,
  CalendarCheck,
  CheckCircle,
  HandHeart,
  MagnifyingGlass,
  PaperPlaneTilt,
  SealCheck,
  ArrowsClockwise,
} from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import { LoopArt } from "@/components/brand/loop-art";
import { PublicShell } from "@/components/layout/public-shell";
import { CategoryIcon } from "@/components/tools/category-icon";
import { PublicToolsPreview } from "@/components/tools/public-preview";
import { buttonClass } from "@/components/ui/button";
import { TOOL_CATEGORIES } from "@/lib/domain/constants";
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

const journey = [
  { icon: MagnifyingGlass, title: "Discover", copy: "Browse what neighbors are happy to lend, by category." },
  { icon: PaperPlaneTilt, title: "Request", copy: "Pick the dates you need and send one clear request." },
  { icon: CheckCircle, title: "Approve", copy: "The lender says yes or no. Approved dates are held for you." },
  { icon: HandHeart, title: "Borrow", copy: "Pick it up, use it, and take care of it like your own." },
  { icon: ArrowsClockwise, title: "Return", copy: "Hand it back and the loop closes. The next neighbor is up." },
];

const trust = [
  {
    icon: CalendarCheck,
    title: "Dates, not guesswork",
    copy: "Every request is for specific dates, and approved loans block the calendar so nobody double-books a drill.",
  },
  {
    icon: SealCheck,
    title: "Lenders stay in control",
    copy: "Nothing leaves the shed without a yes. Lenders approve or decline each request and can earn a trusted badge.",
  },
  {
    icon: BellRinging,
    title: "Gentle nudges built in",
    copy: "Notifications on every request and automatic reminders for anything overdue, so nobody has to chase.",
  },
];

export default function HomePage() {
  return (
    <PublicShell>
      <>
        <section className="hero">
          <div className="container grid items-center gap-12 pb-20 pt-16 lg:grid-cols-[1.1fr_0.9fr] lg:pb-28 lg:pt-24">
            <div>
              <p className="eyebrow">Neighborhood tool sharing</p>
              <h1 className="display mt-5">
                Borrow what you need.{" "}
                <span className="accent-text">Lend what you don&apos;t.</span>
              </h1>
              <p className="hero-lead mt-6 max-w-xl">
                LendLoop helps neighbors share drills, tents, mixers and the
                other tools that sit unused in a garage 360 days a year.
              </p>
              <div className="mt-9 flex flex-wrap gap-3">
                <Link href="/browse" className={buttonClass("onbrand", "lg")}>
                  Explore available tools
                  <ArrowRight size={18} weight="bold" aria-hidden="true" />
                </Link>
                <Link href="/sign-up" className={buttonClass("outline-onbrand", "lg")}>
                  Start lending
                </Link>
              </div>
              <dl className="hero-stats mt-14 max-w-xl">
                {[
                  ["Dated requests", "No more “can I keep it a bit longer?”"],
                  ["Clear yes or no", "Lenders approve every loan"],
                  ["Auto reminders", "Overdue tools get a nudge"],
                ].map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-[15px] font-bold text-white">{k}</dt>
                    <dd className="cap">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="relative mx-auto w-full max-w-md lg:max-w-none">
              <LoopArt className="pointer-events-none absolute -right-16 -top-24 w-[420px] max-w-none opacity-40 blur-[0.5px] lg:-right-24" />
              <div className="glass float-a relative p-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <span className="cat-tile lg" data-tone="cyan" style={{ background: "rgba(20,200,234,.18)", color: "#8fe6f7" }}>
                      <CalendarCheck size={28} weight="duotone" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-xs font-bold uppercase tracking-[0.1em] text-[#8fe6f7]">Scheduled loan</p>
                      <p className="font-display text-xl font-medium text-white">Cordless drill</p>
                    </div>
                  </div>
                  <span className="badge green">approved</span>
                </div>
                <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-xl bg-white/10 p-3">
                    <p className="text-xs text-[#b8b3de]">Pickup</p>
                    <p className="font-bold text-white">Fri 14 Mar</p>
                  </div>
                  <div className="rounded-xl bg-white/10 p-3">
                    <p className="text-xs text-[#b8b3de]">Return by</p>
                    <p className="font-bold text-white">Sun 16 Mar</p>
                  </div>
                </div>
                <div className="mt-4 divide-y divide-white/10">
                  <div className="loan-step done"><span className="dot"><CheckCircle size={14} weight="fill" aria-hidden="true" /></span>Request sent</div>
                  <div className="loan-step done"><span className="dot"><CheckCircle size={14} weight="fill" aria-hidden="true" /></span>Lender approved</div>
                  <div className="loan-step now"><span className="dot"><HandHeart size={14} weight="fill" aria-hidden="true" /></span>Ready for pickup</div>
                </div>
              </div>
              <div className="glass float-b absolute -bottom-10 -left-6 hidden items-center gap-3 px-4 py-3 sm:flex">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-[#14c8ea] text-[#06222b]">
                  <BellRinging size={18} weight="fill" aria-hidden="true" />
                </span>
                <p className="text-[13px] font-semibold leading-tight text-white">
                  Reminder sent
                  <span className="block text-xs font-normal text-[#b8b3de]">Return due tomorrow</span>
                </p>
              </div>
            </div>
          </div>
        </section>

        <section id="how-it-works" className="section">
          <div className="container">
            <div className="mx-auto max-w-2xl text-center">
              <p className="eyebrow justify-center">How it works</p>
              <h2 className="h-section mt-4">Five steps. One loop.</h2>
              <p className="mt-4 text-[17px] leading-7 text-text-muted">
                From &ldquo;does anyone have a ladder?&rdquo; to a tool back on
                its shelf, in a way everyone can follow.
              </p>
            </div>
            <ol className="journey mt-14">
              {journey.map((step, index) => {
                const Icon = step.icon;
                return (
                  <li key={step.title} className="journey-step">
                    <span className="ico">
                      <Icon size={24} weight="duotone" aria-hidden="true" />
                    </span>
                    <span className="n">0{index + 1}</span>
                    <h3>{step.title}</h3>
                    <p>{step.copy}</p>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>

        <section className="border-y border-border bg-surface py-16">
          <div className="container">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="eyebrow">Browse by category</p>
                <h2 className="h-section mt-3">Whatever the weekend needs</h2>
              </div>
              <Link href="/browse" className={buttonClass("tertiary")}>
                See every tool
                <ArrowRight size={16} weight="bold" aria-hidden="true" />
              </Link>
            </div>
            <ul className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-7">
              {TOOL_CATEGORIES.map((category) => (
                <li key={category}>
                  <Link
                    href="/browse"
                    className="card hover flex h-full flex-col items-start gap-4 p-4 no-underline hover:no-underline"
                  >
                    <CategoryIcon category={category} large />
                    <span className="font-display text-[15px] font-medium text-text-strong">{category}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <PublicToolsPreview />

        <section className="section pt-0 md:pt-0">
          <div className="container">
            <div className="mx-auto max-w-2xl text-center">
              <p className="eyebrow justify-center">Why neighbors lend</p>
              <h2 className="h-section mt-4">Built so asking never feels awkward</h2>
            </div>
            <div className="mt-12 grid gap-5 md:grid-cols-3">
              {trust.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.title} className="card card-b">
                    <span className="cat-tile lg" data-tone="violet">
                      <Icon size={28} weight="duotone" aria-hidden="true" />
                    </span>
                    <h3 className="mt-5 text-xl">{item.title}</h3>
                    <p className="mt-2 text-[15px] leading-7 text-text-muted">{item.copy}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section className="container pb-8">
          <div className="cta-band text-center">
            <h2 className="h-section mx-auto max-w-2xl">Most tools get used a few hours a year. Put yours to work.</h2>
            <p className="mx-auto mt-4 max-w-xl text-[17px] leading-7 text-[#cfcbec]">
              Share more, buy less. Join your neighbors and keep useful things moving.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link href="/sign-up" className={buttonClass("onbrand", "lg")}>
                Create a free account
              </Link>
              <Link href="/browse" className={buttonClass("outline-onbrand", "lg")}>
                Browse tools
              </Link>
            </div>
          </div>
        </section>
      </>
    </PublicShell>
  );
}
