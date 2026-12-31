import { describe, expect, it } from "vitest";
import { MUSIC_HOME_SECTIONS } from "@ValenceContracts/schemas/MusicPreferences";
import { arrangeMusicHome } from "@ValenceClient/music/arrangeMusicHome";

describe("arrangeMusicHome", () => {
  it("lays out every section in the usual order where nothing was chosen", () => {
    expect(arrangeMusicHome([], [])).toEqual({ shown: [...MUSIC_HOME_SECTIONS], hidden: [] });
  });

  it("puts the sections placed first, then the rest in the usual order", () => {
    const { shown } = arrangeMusicHome(["yourPlaylists", "recents"], []);

    expect(shown.slice(0, 3)).toEqual(["yourPlaylists", "recents", MUSIC_HOME_SECTIONS[0]]);
    expect(shown).toHaveLength(MUSIC_HOME_SECTIONS.length);
  });

  it("sets the hidden sections apart, keeping each only once", () => {
    const { shown, hidden } = arrangeMusicHome(["recents", "recents"], ["recents"]);

    expect(shown).not.toContain("recents");
    expect(hidden).toEqual(["recents"]);
  });
});
