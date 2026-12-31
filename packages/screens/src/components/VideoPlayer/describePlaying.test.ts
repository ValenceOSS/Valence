import { describe, expect, it } from "vitest";
import { describePlaying } from "@ValenceScreens/components/VideoPlayer/describePlaying";

describe("describePlaying", () => {
  it("names a film by its title and when it is from", () => {
    expect(describePlaying({ title: "Arrival", year: 2016 })).toBe("Arrival (2016)");
  });

  it("names an episode by its programme, where in it this is, and what it is called", () => {
    expect(
      describePlaying({
        title: "Breakage",
        seriesTitle: "Breaking Bad",
        seasonNumber: 2,
        episodeNumber: 5,
        year: 2009,
      }),
    ).toBe("Breaking Bad · S2E5 · Breakage (2009)");
  });

  it("dates an episode by when it was shown, not when its programme began", () => {
    expect(
      describePlaying({
        title: "Felina",
        seriesTitle: "Breaking Bad",
        seasonNumber: 5,
        episodeNumber: 16,
        year: 2008,
        releaseDate: "2013-09-29",
      }),
    ).toBe("Breaking Bad · S5E16 · Felina (2013)");
  });

  it("names a double episode by both of its numbers", () => {
    expect(
      describePlaying({
        title: "Pilot / Second",
        seriesTitle: "Show",
        seasonNumber: 1,
        episodeNumber: 1,
        episodeNumberEnd: 2,
        year: null,
      }),
    ).toBe("Show · S1E1–2 · Pilot / Second");
  });

  it("says the programme without a place in it where the numbering is unknown", () => {
    expect(describePlaying({ title: "Breakage", seriesTitle: "Breaking Bad", year: 2009 })).toBe(
      "Breaking Bad · Breakage (2009)",
    );
  });

  it("leaves the year out rather than drawing a gap where nothing was matched", () => {
    expect(describePlaying({ title: "Arrival" })).toBe("Arrival");
    expect(describePlaying({ title: "Arrival", year: null })).toBe("Arrival");
  });

  it("leaves the place out where only half the numbering is known", () => {
    expect(
      describePlaying({ title: "Breakage", seriesTitle: "Breaking Bad", seasonNumber: 2 }),
    ).toBe("Breaking Bad · Breakage");
  });

  it("counts a zeroth season as a place, since specials are numbered from nothing", () => {
    expect(
      describePlaying({
        title: "Good Cop Bad Cop",
        seriesTitle: "Breaking Bad",
        seasonNumber: 0,
        episodeNumber: 1,
      }),
    ).toBe("Breaking Bad · S0E1 · Good Cop Bad Cop");
  });
});
