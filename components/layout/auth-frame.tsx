import { CalendarCheck, HandHeart, SealCheck } from "@phosphor-icons/react/dist/ssr";
import { LoopArt } from "@/components/brand/loop-art";

const points = [
  { icon: CalendarCheck, text: "Request tools for the exact dates you need" },
  { icon: SealCheck, text: "Lenders approve every loan, nothing leaves unasked" },
  { icon: HandHeart, text: "Reminders keep returns friendly and on time" },
];

/** Split-screen frame shared by sign-in and sign-up. */
export function AuthFrame({
  heading,
  children,
}: {
  heading: string;
  children: React.ReactNode;
}) {
  return (
    <div className="auth-split">
      <aside className="auth-art" aria-hidden={false}>
        <LoopArt className="pointer-events-none absolute -bottom-48 -right-44 w-[560px] opacity-25" />
        <p className="eyebrow relative !text-[#bdeef8]">Neighborhood tool sharing</p>
        <div className="relative">
          <h2 className="display !text-[44px] !leading-[1.05]">{heading}</h2>
          <ul className="mt-10 grid gap-5">
            {points.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-4 text-[15px] text-[#e7e4fb]">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/10">
                  <Icon size={20} weight="duotone" aria-hidden="true" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-sm text-[#b8b3de]">Share more, buy less.</p>
      </aside>
      <div className="auth-form">{children}</div>
    </div>
  );
}
