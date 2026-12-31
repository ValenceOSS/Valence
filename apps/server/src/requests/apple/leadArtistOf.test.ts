import { describe, expect, it } from "vitest";
import { leadArtistOf } from "@ValenceServer/requests/apple/leadArtistOf";

describe("leadArtistOf", () => {
  it("keeps the lead artist of a credit that names others with them", () => {
    expect(leadArtistOf("Drake feat. Rihanna", "drake")).toBe("Drake");
    expect(leadArtistOf("Calvin Harris, Dua Lipa", "calvin-harris")).toBe("Calvin Harris");
  });

  it("keeps a name that holds an ampersand where the artist’s own address says so", () => {
    expect(leadArtistOf("Simon & Garfunkel", "simon-garfunkel")).toBe("Simon & Garfunkel");
    expect(leadArtistOf("Beyoncé & JAY-Z", "beyonce")).toBe("Beyoncé");
  });

  it("takes what comes before the first comma where nothing else says", () => {
    expect(leadArtistOf("Tyler, The Creator", null)).toBe("Tyler");
    expect(leadArtistOf("Someone feat. Other", "nobody")).toBe("Someone feat. Other");
  });
});
