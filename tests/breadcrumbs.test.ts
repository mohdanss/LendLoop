import { describe, expect, it } from "vitest";
import { breadcrumbsFor } from "../lib/breadcrumbs";

const labels = (path: string) => breadcrumbsFor(path).map((crumb) => crumb.label);

describe("breadcrumbs", () => {
  it("shows a single current crumb on the overview", () => {
    expect(breadcrumbsFor("/dashboard")).toEqual([{ label: "Overview" }]);
  });

  it("builds trails for dashboard pages with links on every crumb but the last", () => {
    expect(labels("/dashboard/listings")).toEqual(["Overview", "My listings"]);
    expect(labels("/dashboard/listings/new")).toEqual(["Overview", "My listings", "New listing"]);
    expect(labels("/dashboard/listings/abc123/edit")).toEqual(["Overview", "My listings", "Edit listing"]);
    const trail = breadcrumbsFor("/dashboard/tools/abc123");
    expect(trail.map((crumb) => crumb.label)).toEqual(["Overview", "Browse tools", "Tool details"]);
    expect(trail[1]!.href).toBe("/dashboard/browse");
    expect(trail[2]!.href).toBeUndefined();
  });

  it("builds trails for admin pages", () => {
    expect(labels("/admin")).toEqual(["Overview", "Admin console"]);
    expect(labels("/admin/audit")).toEqual(["Overview", "Admin console", "Audit log"]);
    expect(labels("/admin/automation/")).toEqual(["Overview", "Admin console", "Automation status"]);
  });

  it("covers public pages shown inside the signed-in shell", () => {
    expect(labels("/browse")).toEqual(["Overview", "Browse tools"]);
    expect(labels("/browse/xyz")).toEqual(["Overview", "Browse tools", "Tool details"]);
    expect(labels("/privacy")).toEqual(["Overview", "Privacy"]);
  });

  it("never returns an empty trail", () => {
    expect(breadcrumbsFor("/something-unknown").length).toBeGreaterThan(0);
  });
});
