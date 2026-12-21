export const SITE_NAME = "LendLoop";
export const SITE_TAGLINE = "Borrow what you need. Lend what you don't.";
export const DEFAULT_DESCRIPTION =
  "LendLoop is a neighborhood tool-sharing app. Browse listed tools, request dates, and keep loans moving between neighbors.";

/** Documented local fallback when no site URL is configured. */
export const LOCAL_SITE_URL = "http://localhost:3000";

export function getSiteUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() || process.env.SITE_URL?.trim();
  if (raw) {
    try {
      return new URL(raw).origin;
    } catch {
      // Ignore an invalid configured value and use the local fallback.
    }
  }

  const port = process.env.PORT?.trim();
  if (port && port !== "3000") {
    return `http://localhost:${port}`;
  }
  return LOCAL_SITE_URL;
}

export function absoluteUrl(path = "/"): string {
  return new URL(path, `${getSiteUrl()}/`).toString();
}
