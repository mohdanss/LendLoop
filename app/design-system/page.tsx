import {
  Bell,
  CalendarCheck,
  Handshake,
  MagnifyingGlass,
  Plus,
  Wrench,
} from "@phosphor-icons/react/dist/ssr";
import { PublicShell } from "@/components/layout/public-shell";
import { LoopArt } from "@/components/brand/loop-art";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Label } from "@/components/ui/input";
import { ToolCard } from "@/components/tools/tool-card";
import { CategoryIcon } from "@/components/tools/category-icon";
import { TOOL_CATEGORIES } from "@/lib/domain/constants";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Design system",
  description:
    "The LendLoop design system: logo, color, type, spacing and components.",
  path: "/design-system",
});

const brandColors = [
  { name: "Deep purple", token: "--purple-900", hex: "#21134D", use: "Hero surfaces, nav, primary dark", dark: true },
  { name: "Violet", token: "--brand-500", hex: "#5631A1", use: "Primary actions & links (light)", dark: true },
  { name: "Electric cyan", token: "--accent", hex: "#14C8EA", use: "Highlights, focus ring, primary (dark)", dark: false },
  { name: "Signal blue", token: "--blue-500", hex: "#4289E8", use: "Gradient midpoint, charts", dark: true },
  { name: "Midnight navy", token: "--navy-900", hex: "#17152F", use: "Text & high-contrast surfaces", dark: true },
];

const neutrals = [
  ["Surface", "#FFFFFF", "--surface"],
  ["Canvas", "#F7F7FA", "--bg"],
  ["Border", "#E8E7ED", "--border"],
  ["Muted text", "#615F78", "--text-muted"],
  ["Body text", "#3B3951", "--text"],
  ["Strong text", "#17152F", "--text-strong"],
];

const status = [
  ["Success", "--green-700", "#0B7A5A", "#E3F6EF"],
  ["Warning", "--yellow-700", "#8A5300", "#FFF3DF"],
  ["Danger", "--red-700", "#B92F3A", "#FDECEE"],
  ["Info", "--accent-700", "#0A7189", "#E2F8FC"],
];

const logos = [
  { file: "lendloop-logo.svg", label: "Primary · light", bg: "#FFFFFF", border: true },
  { file: "lendloop-logo-dark.svg", label: "Reversed · deep purple", bg: "#21134D" },
  { file: "lendloop-logo-mono-navy.svg", label: "Mono · navy", bg: "#F7F7FA", border: true },
  { file: "lendloop-logo-mono-white.svg", label: "Mono · white", bg: "#17152F" },
];

function Section({ id, eyebrow, title, children }: { id: string; eyebrow: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="border-t border-border py-14">
      <p className="eyebrow">{eyebrow}</p>
      <h2 className="h-section mt-3">{title}</h2>
      <div className="mt-8">{children}</div>
    </section>
  );
}

export default function DesignSystemPage() {
  return (
    <PublicShell>
      <section className="hero">
        <div className="container relative py-16 md:py-24">
          <LoopArt className="pointer-events-none absolute -right-20 -top-10 hidden w-[420px] opacity-30 md:block" />
          <p className="eyebrow">Design system · v1</p>
          <h1 className="display mt-4 max-w-3xl">Loop: the LendLoop design system.</h1>
          <p className="hero-lead mt-5 max-w-2xl">
            One identity for borrowing and lending: two interlocked loops, the
            parent brand&apos;s purple, cyan and navy, and a calm, trustworthy
            interface that gets out of the way of a neighbor-to-neighbor hand-off.
          </p>
          <nav className="mt-8 flex flex-wrap gap-2" aria-label="Sections">
            {["logo", "color", "type", "space", "components"].map((s) => (
              <a key={s} href={`#${s}`} className="chip !text-[#17152f]">
                {s[0].toUpperCase() + s.slice(1)}
              </a>
            ))}
          </nav>
        </div>
      </section>

      <div className="container pb-20">
        <Section id="logo" eyebrow="01 · Identity" title="Logo">
          <div className="grid gap-6 lg:grid-cols-[1fr_1.3fr]">
            <div className="card card-b">
              <h3 className="text-xl">Two loops, one hand-off</h3>
              <p className="mt-3 leading-7 text-text-muted">
                The mark is two interlocked rounded loops: the lender and the
                borrower, linked by a single tool. The cyan loop passes over at
                the top and under at the bottom, so the link reads as a true
                weave, not an overlap. The gradient runs cyan to violet, the
                signature sweep of the parent brand, left to right and top to
                bottom, to suggest a tool moving from one hand to the next.
              </p>
              <ul className="mt-5 grid gap-2 text-sm text-text-muted">
                <li><b className="text-text-strong">Wordmark:</b> Plus Jakarta Sans ExtraBold, tracking −0.7px, converted to outlines.</li>
                <li><b className="text-text-strong">Clear space:</b> the height of one loop, on all sides.</li>
                <li><b className="text-text-strong">Minimum size:</b> 96px wide for the lockup, 16px for the favicon.</li>
                <li><b className="text-text-strong">Don&apos;t:</b> recolor, stretch, rotate, add effects or retype the wordmark.</li>
              </ul>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {logos.map((logo) => (
                <figure key={logo.file} className="m-0">
                  <div
                    className="grid h-28 place-items-center rounded-2xl"
                    style={{ background: logo.bg, border: logo.border ? "1px solid var(--border)" : undefined }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/brand/${logo.file}`} alt={`LendLoop logo, ${logo.label}`} height={34} style={{ height: 34 }} />
                  </div>
                  <figcaption className="mt-2 text-[13px] font-semibold text-text-muted">{logo.label}</figcaption>
                </figure>
              ))}
            </div>
          </div>

          <div className="mt-6 grid gap-6 md:grid-cols-3">
            <div className="card card-b flex items-center gap-5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/lendloop-mark.svg" alt="LendLoop app icon" width={88} height={88} />
              <div>
                <h3 className="text-lg">App icon</h3>
                <p className="mt-1 text-sm text-text-muted">Deep purple tile, 12.5% radius. Used for PWA and Apple touch icons.</p>
              </div>
            </div>
            <div className="card card-b">
              <div className="flex items-end gap-4">
                {[64, 32, 16].map((size) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={size} src="/brand/favicon.svg" alt={`Favicon at ${size}px`} width={size} height={size} />
                ))}
              </div>
              <h3 className="mt-4 text-lg">Favicon</h3>
              <p className="mt-1 text-sm text-text-muted">Heavier stroke (6.4 vs 4.6) so the weave survives at 16px. Ships as SVG, ICO and PNG.</p>
            </div>
            <div className="card card-b">
              <div className="flex gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/brand/lendloop-glyph.svg" alt="LendLoop glyph" height={72} style={{ height: 72 }} />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/brand/lendloop-glyph-navy.svg" alt="LendLoop glyph, navy" height={72} style={{ height: 72 }} />
              </div>
              <h3 className="mt-4 text-lg">Glyph</h3>
              <p className="mt-1 text-sm text-text-muted">For spots where the name is already present: avatars, stamps, empty states.</p>
            </div>
          </div>
        </Section>

        <Section id="color" eyebrow="02 · Color" title="Parent palette, tuned for product UI">
          <p className="max-w-2xl leading-7 text-text-muted">
            The five brand colors come from the parent brand reference pack.
            Violet carries interaction on light surfaces because cyan fails
            text contrast on white; cyan takes over on dark. The signature
            gradient is reserved for the logo, the active-nav marker and eyebrow
            rules, never a full component fill.
          </p>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {brandColors.map((c) => (
              <div key={c.token} className="overflow-hidden rounded-2xl border border-border bg-surface">
                <div className="h-28 p-4" style={{ background: c.hex, color: c.dark ? "#fff" : "#06222B" }}>
                  <p className="text-lg font-bold" style={{ color: c.dark ? "#fff" : "#06222B" }}>{c.name}</p>
                </div>
                <div className="p-4">
                  <p className="font-mono text-[13px] text-text-strong">{c.hex}</p>
                  <p className="font-mono text-xs text-text-muted">{c.token}</p>
                  <p className="mt-2 text-[13px] leading-5 text-text-muted">{c.use}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 h-20 rounded-2xl" style={{ background: "var(--gradient-brand)" }} role="img" aria-label="Signature gradient from cyan through blue to violet" />
          <p className="mt-2 font-mono text-xs text-text-muted">--gradient-brand: linear-gradient(100deg, #14C8EA 0%, #4289E8 48%, #5631A1 100%)</p>

          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            <div>
              <h3 className="mb-3 text-lg">Neutrals</h3>
              <div className="grid grid-cols-3 gap-3">
                {neutrals.map(([name, hex, token]) => (
                  <div key={token}>
                    <div className="h-14 rounded-xl border border-border" style={{ background: hex }} />
                    <p className="mt-2 text-[13px] font-semibold text-text-strong">{name}</p>
                    <p className="font-mono text-[11px] text-text-muted">{hex}</p>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <h3 className="mb-3 text-lg">Status</h3>
              <div className="grid grid-cols-2 gap-3">
                {status.map(([name, , fg, bg]) => (
                  <div key={name} className="rounded-xl p-3" style={{ background: bg, color: fg }}>
                    <p className="text-sm font-bold">{name}</p>
                    <p className="font-mono text-[11px]">{fg} on {bg}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <p className="mt-6 rounded-xl bg-primary-soft p-4 text-sm leading-6 text-text">
            <b className="text-text-strong">Contrast.</b> Body text #3B3951 on white is 11.1:1; muted #615F78 is 6.1:1; white on violet #5631A1 is 8.9:1; navy on cyan #14C8EA is 8.8:1. Status colors never rely on hue alone: every badge carries a dot and a word.
          </p>
        </Section>

        <Section id="type" eyebrow="03 · Typography" title="Plus Jakarta Sans">
          <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
            <div className="card card-b space-y-6">
              <div><p className="font-mono text-xs text-text-muted">Display · 800 · clamp(40–68) / 1.02 · −4%</p><p className="display mt-1 !text-[56px]">Borrow what you need.</p></div>
              <div><p className="font-mono text-xs text-text-muted">Section · 800 · clamp(28–40) / 1.1 · −3%</p><p className="h-section mt-1">Five steps. One loop.</p></div>
              <div><p className="font-mono text-xs text-text-muted">Page title · 800 · 30–34 / 1.15 · −3.5%</p><p className="page-title mt-1">Incoming requests</p></div>
              <div><p className="font-mono text-xs text-text-muted">Card title · 700 · 18 / 1.25 · −2%</p><p className="font-display mt-1 text-lg font-bold">Cordless drill</p></div>
              <div><p className="font-mono text-xs text-text-muted">Body · 400 · 15 / 1.6</p><p className="mt-1 max-w-prose">Most tools are used for a few hours a year. LendLoop keeps useful things moving between neighbors.</p></div>
              <div><p className="font-mono text-xs text-text-muted">Eyebrow · 700 · 11.5 · +12% · caps</p><p className="eyebrow mt-1">Neighborhood tool sharing</p></div>
              <div><p className="font-mono text-xs text-text-muted">Mono · JetBrains Mono · dates, codes, tokens</p><p className="mt-1 font-mono text-sm">Fri 14 Mar → Sun 16 Mar</p></div>
            </div>
            <div className="card card-b">
              <p className="font-display text-[120px] font-extrabold leading-none tracking-[-0.05em] text-text-strong">Aa</p>
              <p className="mt-4 font-display text-xl font-bold">Contemporary, clean, sans-serif.</p>
              <p className="mt-2 text-sm leading-6 text-text-muted">Matches the parent brand&apos;s direction: confident headlines, quiet body text, generous line height. Weights 400 to 800, one family for display and body so the hierarchy comes from size and weight, not font switching.</p>
              <p className="mt-4 break-all font-display text-sm tracking-wide text-text-muted">ABCDEFGHIJKLMNOPQRSTUVWXYZ abcdefghijklmnopqrstuvwxyz 0123456789</p>
            </div>
          </div>
        </Section>

        <Section id="space" eyebrow="04 · Space, shape, depth" title="8-point rhythm">
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="card card-b">
              <h3 className="mb-4 text-lg">Spacing</h3>
              {[4, 8, 12, 16, 24, 32, 48, 64].map((n) => (
                <div key={n} className="mb-2 flex items-center gap-3">
                  <span className="w-10 font-mono text-xs text-text-muted">{n}px</span>
                  <span className="h-3 rounded-full" style={{ width: n * 2.5, background: "var(--gradient-brand)" }} />
                </div>
              ))}
            </div>
            <div className="card card-b">
              <h3 className="mb-4 text-lg">Radius</h3>
              <div className="grid grid-cols-2 gap-3">
                {[["Button / input", 10], ["Card", 16], ["Modal / CTA", 24], ["Pill / badge", 999]].map(([label, r]) => (
                  <div key={label as string}>
                    <div className="h-16 border-2 border-brand-300 bg-primary-soft" style={{ borderRadius: r as number }} />
                    <p className="mt-1.5 text-xs font-semibold text-text-muted">{label} · {r === 999 ? "pill" : `${r}px`}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="card card-b">
              <h3 className="mb-4 text-lg">Elevation</h3>
              <div className="grid grid-cols-2 gap-4">
                {["e1", "e2", "e3", "e4"].map((e) => (
                  <div key={e} className="grid h-16 place-items-center rounded-xl bg-surface font-mono text-xs text-text-muted" style={{ boxShadow: `var(--${e})` }}>
                    --{e}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Section>

        <Section id="components" eyebrow="05 · Components" title="The kit in use">
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="card card-b space-y-5">
              <h3 className="text-lg">Buttons</h3>
              <div className="flex flex-wrap gap-3">
                <Button><Plus size={16} weight="bold" aria-hidden="true" />Primary</Button>
                <Button variant="secondary">Secondary</Button>
                <Button variant="tertiary">Tertiary</Button>
                <Button variant="ghost">Ghost</Button>
                <Button variant="danger">Danger</Button>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Button size="lg">Large</Button>
                <Button size="sm">Small</Button>
                <Button loading>Saving</Button>
                <Button disabled>Disabled</Button>
              </div>
              <div className="hero flex flex-wrap gap-3 rounded-2xl p-5">
                <Button variant="onbrand">On brand</Button>
                <Button variant="outline-onbrand">Outline on brand</Button>
              </div>
            </div>

            <div className="card card-b space-y-4">
              <h3 className="text-lg">Form fields</h3>
              <div>
                <Label htmlFor="ds-q">Search</Label>
                <div className="search-field"><MagnifyingGlass size={18} aria-hidden="true" /><Input id="ds-q" placeholder="Search by name" /></div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div><Label htmlFor="ds-a">Start date</Label><Input id="ds-a" type="date" /></div>
                <div>
                  <Label htmlFor="ds-b">Category</Label>
                  <select id="ds-b" className="select" defaultValue="Power tools">{TOOL_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
                </div>
              </div>
              <div>
                <Label htmlFor="ds-e">With an error</Label>
                <Input id="ds-e" aria-invalid="true" defaultValue="Garden" />
                <p role="alert" className="mt-1.5 text-xs font-semibold text-danger">End date must be after the start date.</p>
              </div>
            </div>

            <div className="card card-b space-y-4">
              <h3 className="text-lg">Status badges</h3>
              <div className="flex flex-wrap gap-2">
                {["pending", "approved", "declined", "scheduled", "active", "overdue", "returned", "available", "on_loan", "trusted"].map((s) => <StatusBadge key={s} status={s} />)}
              </div>
              <h3 className="pt-2 text-lg">Alerts</h3>
              <div className="alert info"><Bell size={18} aria-hidden="true" /><p>A reminder goes out one day before the return date.</p></div>
              <div className="alert warning"><CalendarCheck size={18} aria-hidden="true" /><p>These dates overlap an approved loan.</p></div>
            </div>

            <div className="card card-b space-y-4">
              <h3 className="text-lg">Category tiles</h3>
              <div className="flex flex-wrap gap-3">{TOOL_CATEGORIES.map((c) => <CategoryIcon key={c} category={c} large />)}</div>
              <h3 className="pt-2 text-lg">Stat card</h3>
              <div className="card stat-card max-w-[240px]">
                <div className="stat-top"><span>Active loans</span><span className="cat-tile" data-tone="violet" style={{ width: 34, height: 34, borderRadius: 10 }}><Handshake size={18} weight="duotone" aria-hidden="true" /></span></div>
                <p className="stat"><span className="v">12</span></p>
              </div>
            </div>
          </div>

          <h3 className="mb-4 mt-10 text-lg">Tool card</h3>
          <div className="grid gap-4 md:grid-cols-3">
            <ToolCard href="#components" name="Cordless drill" category="Power tools" condition="Like new" description="18V drill with two batteries, charger and a set of bits." availableToday trusted cta="Request tool" />
            <ToolCard href="#components" name="Four-person tent" category="Camping" condition="Good" description="Waterproof, sets up in ten minutes, carry bag included." availableToday={false} cta="Request tool" />
            <ToolCard href="#components" name="Stand mixer" category="Kitchen" teaser="Sign in to see condition, availability and request dates." cta="View tool" />
          </div>

          <h3 className="mb-4 mt-10 text-lg">Empty state</h3>
          <EmptyState title="No incoming requests" description="When a neighbor asks to borrow one of your tools, it will show up here." actionHref="/dashboard/listings" actionLabel="View my listings" />

          <h3 className="mb-4 mt-10 text-lg">Motion & accessibility</h3>
          <div className="grid gap-4 md:grid-cols-3">
            {[
              [Wrench, "Motion", "150–260ms, one ease curve (0.2, 0.7, 0.2, 1). Hover lifts 1–4px. All motion stops under prefers-reduced-motion."],
              [CalendarCheck, "Focus", "A 2px cyan ring with 2px offset on every interactive element; inputs add a 4px halo."],
              [Handshake, "Targets & labels", "Controls are 40–52px tall. Every field has a visible label; state is never color-only."],
            ].map(([Icon, title, copy]) => {
              const I = Icon as typeof Wrench;
              return (
                <div key={title as string} className="card card-b">
                  <span className="cat-tile" data-tone="violet"><I size={22} weight="duotone" aria-hidden="true" /></span>
                  <h4 className="mt-4 text-lg">{title as string}</h4>
                  <p className="mt-1.5 text-sm leading-6 text-text-muted">{copy as string}</p>
                </div>
              );
            })}
          </div>
        </Section>
      </div>
    </PublicShell>
  );
}
