import type { Metadata } from "next";
import { ConvexHttpClient } from "convex/browser";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { pageMetadata } from "@/lib/seo";
import { configuredConvexUrl } from "@/lib/utils";

type ToolLayoutProps = {
  children: React.ReactNode;
  params: Promise<{ toolId: string }>;
};

async function publicTool(toolId: string) {
  const convexUrl = configuredConvexUrl();
  if (!convexUrl) return null;
  try {
    const client = new ConvexHttpClient(convexUrl);
    return await client.query(api.tools.getPublic, {
      toolId: toolId as Id<"tools">,
    });
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ toolId: string }>;
}): Promise<Metadata> {
  const { toolId } = await params;
  const tool = await publicTool(toolId);
  if (!tool) {
    return pageMetadata({
      title: "Tool",
      description:
        "This LendLoop listing is locked for guests. Sign in to see details and request dates.",
      path: `/browse/${toolId}`,
    });
  }

  return pageMetadata({
    title: tool.name,
    description: `${tool.name} is listed under ${tool.category} on LendLoop. Sign in to open the listing and request dates.`,
    path: `/browse/${tool._id}`,
  });
}

export default function PublicToolLayout({ children }: ToolLayoutProps) {
  return children;
}
