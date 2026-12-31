import { describe, expect, it } from "vitest";
import { theDiscordLogo } from "@ValenceClient/discord/theDiscordLogo";

describe("theDiscordLogo", () => {
  it("names the light or dark logo a release wears, whatever a dev build chose", () => {
    expect(theDiscordLogo({ logo: "light", showsDevLogo: true }, false)).toBe("valence-desktop");
    expect(theDiscordLogo({ logo: "dark", showsDevLogo: true }, false)).toBe(
      "valence-desktop-dark",
    );
  });

  it("names the dev logo for a build still being worked on", () => {
    expect(theDiscordLogo({ logo: "light", showsDevLogo: true }, true)).toBe("valence-desktop-dev");
    expect(theDiscordLogo({ logo: "dark", showsDevLogo: true }, true)).toBe(
      "valence-desktop-dev-dark",
    );
  });

  it("names the release logo in a dev build where the profile chose it", () => {
    expect(theDiscordLogo({ logo: "dark", showsDevLogo: false }, true)).toBe(
      "valence-desktop-dark",
    );
  });
});
