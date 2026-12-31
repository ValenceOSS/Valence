import { parentPanelOf } from "@ValenceMobile/components/TheAccount/parentPanelOf";

const SAM = "00000000-0000-4000-8000-000000000003";

describe("parentPanelOf", () => {
  it("takes a profile back to the list of them", () => {
    expect(parentPanelOf(`profile:${SAM}`)).toBe("profiles");
  });

  it.each(["blocked", "allowed", "screenTime"])(
    "takes a profile’s %s page back to its parental controls",
    (part) => {
      expect(parentPanelOf(`profile:${SAM}:${part}`)).toBe(`profile:${SAM}:controls`);
    },
  );

  it("takes a profile’s other pages back to the profile", () => {
    expect(parentPanelOf(`profile:${SAM}:controls`)).toBe(`profile:${SAM}`);
  });

  it("takes the account’s own pages back to the account", () => {
    expect(parentPanelOf("security")).toBeNull();
    expect(parentPanelOf("profiles")).toBeNull();
    expect(parentPanelOf("plugin:anilist:tracking")).toBeNull();
  });

  it("takes the profile page that names no profile back to the account", () => {
    expect(parentPanelOf("profile")).toBeNull();
  });
});
