import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Browse tools",
  description:
    "Browse neighborhood tools listed on LendLoop. Public visitors can see names and categories, then sign in to open a listing and request dates.",
  path: "/browse",
});

export default function BrowseLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
