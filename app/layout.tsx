import type { Metadata } from "next";
import Script from "next/script";
import {
  Bricolage_Grotesque,
  DM_Sans,
  Google_Sans_Flex,
  JetBrains_Mono,
} from "next/font/google";
import { Providers } from "@/components/providers";
import { rootMetadata } from "@/lib/seo";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-bricolage",
  weight: ["400", "500", "600", "700"],
  display: "optional",
  adjustFontFallback: true,
  preload: true,
});

const googleSansFlex = Google_Sans_Flex({
  subsets: ["latin"],
  variable: "--font-google-sans-flex",
  weight: ["400", "500", "600", "700"],
  display: "optional",
  adjustFontFallback: true,
  preload: true,
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  weight: ["400", "500", "600"],
  display: "optional",
  adjustFontFallback: true,
  preload: true,
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  weight: ["400", "500"],
  display: "optional",
  adjustFontFallback: true,
  preload: false,
});

export const metadata: Metadata = rootMetadata();

const themeScript = `(function(){try{var stored=localStorage.getItem("lendloop-theme");var theme=stored==="dark"||stored==="light"?stored:(window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");document.documentElement.dataset.theme=theme;}catch(e){document.documentElement.dataset.theme="light";}})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${bricolage.variable} ${googleSansFlex.variable} ${dmSans.variable} ${jetbrains.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className={`${googleSansFlex.className} flex min-h-full flex-col`}>
        <Script id="lendloop-theme" strategy="beforeInteractive">
          {themeScript}
        </Script>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
