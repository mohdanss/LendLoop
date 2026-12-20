import { PublicFooter } from "./public-footer";
import { PublicHeader } from "./public-header";
import { SetupBanner } from "@/components/setup-banner";

export function PublicShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SetupBanner />
      <PublicHeader />
      <div className="flex-1">{children}</div>
      <PublicFooter />
    </>
  );
}
