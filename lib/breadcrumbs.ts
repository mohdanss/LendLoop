export type Crumb = { label: string; href?: string };

const HOME: Crumb = { label: "Overview", href: "/dashboard" };

const ADMIN_PAGES: Record<string, string> = {
  loans: "All loans",
  tools: "Tool listings",
  lenders: "Trusted lenders",
  automation: "Automation status",
  audit: "Audit log",
};

/**
 * Breadcrumb trail for a signed-in route. Pure so it can be unit tested; the
 * last crumb has no href because it is the current page.
 */
export function breadcrumbsFor(pathname: string): Crumb[] {
  const path = pathname.replace(/\/+$/, "") || "/";
  const parts = path.split("/").filter(Boolean);
  const [root, section, third, fourth] = parts;

  if (path === "/" || path === "/dashboard") return [{ label: "Overview" }];

  if (root === "dashboard") {
    switch (section) {
      case "browse":
        return [HOME, { label: "Browse tools" }];
      case "tools":
        return [HOME, { label: "Browse tools", href: "/dashboard/browse" }, { label: "Tool details" }];
      case "listings": {
        const listings = { label: "My listings", href: "/dashboard/listings" };
        if (!third) return [HOME, { label: "My listings" }];
        if (third === "new") return [HOME, listings, { label: "New listing" }];
        if (fourth === "edit") return [HOME, listings, { label: "Edit listing" }];
        return [HOME, listings];
      }
      case "incoming":
        return [HOME, { label: "Incoming requests" }];
      case "requests":
        return [HOME, { label: "My requests" }];
      case "loans":
        return [HOME, { label: "Active loans" }];
      case "settings":
        return [HOME, { label: "Settings" }];
      default:
        return [HOME];
    }
  }

  if (root === "admin") {
    const admin = { label: "Admin console", href: "/admin" };
    if (!section) return [HOME, { label: "Admin console" }];
    const label = ADMIN_PAGES[section];
    return label ? [HOME, admin, { label }] : [HOME, admin];
  }

  if (root === "browse") {
    return third === undefined && !section
      ? [HOME, { label: "Browse tools" }]
      : [HOME, { label: "Browse tools", href: "/browse" }, { label: "Tool details" }];
  }

  const publicPages: Record<string, string> = {
    about: "About",
    privacy: "Privacy",
    terms: "Terms",
  };
  if (root && publicPages[root]) return [HOME, { label: publicPages[root] }];

  return [HOME];
}
