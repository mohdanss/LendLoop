import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Get started",
  description:
    "Create a LendLoop account to list tools, request borrows, and track returns with neighbors.",
  path: "/sign-up",
  index: false,
});

export default function SignUpLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
