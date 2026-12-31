import { describe, expect, it } from "vitest";
import { leadArtist } from "@ValenceServer/playlists/import/leadArtist";

describe("leadArtist", () => {
  it("keeps the first of several artists credited", () => {
    expect(leadArtist("Drake, Rihanna")).toBe("Drake");
    expect(leadArtist("Simon & Garfunkel")).toBe("Simon");
    expect(leadArtist("Calvin Harris feat. Dua Lipa")).toBe("Calvin Harris");
    expect(leadArtist("Skrillex x Diplo")).toBe("Skrillex");
    expect(leadArtist("A; B")).toBe("A");
  });

  it("keeps one artist as they are", () => {
    expect(leadArtist("Taylor Swift")).toBe("Taylor Swift");
  });
});
