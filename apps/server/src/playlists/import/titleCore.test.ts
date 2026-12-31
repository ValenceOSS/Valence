import { describe, expect, it } from "vitest";
import { titleCore } from "@ValenceServer/playlists/import/titleCore";

describe("titleCore", () => {
  it("keeps a song’s title before any dash or bracket", () => {
    expect(titleCore("Bohemian Rhapsody - Remastered 2011")).toBe("Bohemian Rhapsody");
    expect(titleCore("Hey Jude (Live)")).toBe("Hey Jude");
    expect(titleCore("Song [Edit]")).toBe("Song");
  });

  it("keeps the whole title where nothing would be left", () => {
    expect(titleCore("(Untitled)")).toBe("(Untitled)");
    expect(titleCore("  Plain  ")).toBe("Plain");
  });
});
