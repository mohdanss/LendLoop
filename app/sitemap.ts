import type { MetadataRoute } from "next";
import { ConvexHttpClient } from "convex/browser";
import { api } from "@/convex/_generated/api";
import { absoluteUrl } from "@/lib/site";
import { configuredConvexUrl } from "@/lib/utils";

const publicPaths = ["/", "/browse", "/about", "/privacy", "/terms"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = publicPaths.map((path) => ({
    url: absoluteUrl(path),
    changeFrequency: path === "/" || path === "/browse" ? "daily" : "monthly",
    priority: path === "/" ? 1 : 0.7,
  }));

  const convexUrl = configuredConvexUrl();
  if (!convexUrl) return entries;

  try {
    const client = new ConvexHttpClient(convexUrl);
    let cursor: string | null = null;
    for (let page = 0; page < 10; page += 1) {
      const result: {
        page: Array<{ _id: string }>;
        isDone: boolean;
        continueCursor: string;
      } = await client.query(api.tools.listPublic, {
        paginationOpts: { numItems: 50, cursor },
      });
      for (const tool of result.page) {
        entries.push({
          url: absoluteUrl(`/browse/${tool._id}`),
          changeFrequency: "weekly",
          priority: 0.6,
        });
      }
      if (result.isDone) break;
      cursor = result.continueCursor;
    }
  } catch {
    // Keep the static public routes if Convex is unreachable.
  }

  return entries;
}
