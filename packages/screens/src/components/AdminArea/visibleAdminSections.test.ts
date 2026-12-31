import { describe, expect, it } from "vitest";
import { ADMIN_SECTIONS } from "@ValenceScreens/components/AdminArea/adminSections";
import { visibleAdminSections } from "@ValenceScreens/components/AdminArea/visibleAdminSections";

describe("visibleAdminSections", () => {
  it("shows every section where requesting is on", () => {
    expect(visibleAdminSections(true).map((section) => section.label)).toEqual(
      ADMIN_SECTIONS.map((section) => section.label),
    );
  });

  it("leaves the Requests group out entirely where requesting is off", () => {
    const shown = visibleAdminSections(false);

    expect(shown.map((section) => section.label)).not.toContain("Requests");
    const ids = shown.flatMap((section) => section.items.map((item) => item.id));

    expect(ids).not.toContain("requests");
    expect(ids).not.toContain("indexers");
    expect(ids).not.toContain("downloads");
    expect(ids).not.toContain("profiles");
    expect(ids).not.toContain("catalogue");
  });
});
