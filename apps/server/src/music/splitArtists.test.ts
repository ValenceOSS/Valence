import { describe, expect, it } from "vitest";
import { splitArtists } from "@ValenceServer/music/splitArtists";

describe("splitArtists", () => {
  it("credits a guest named after feat.", () => {
    expect(splitArtists(["Drake feat. Rihanna"])).toEqual(["Drake", "Rihanna"]);
    expect(splitArtists(["Drake ft. Rihanna"])).toEqual(["Drake", "Rihanna"]);
  });

  it("reads several values as several artists", () => {
    expect(splitArtists(["Daft Punk", "Pharrell Williams"])).toEqual([
      "Daft Punk",
      "Pharrell Williams",
    ]);
  });

  it("splits a list separated the way taggers separate them", () => {
    expect(splitArtists(["A; B / C"])).toEqual(["A", "B", "C"]);
  });

  it("leaves an act with an ampersand in its name alone", () => {
    expect(splitArtists(["Simon & Garfunkel"])).toEqual(["Simon & Garfunkel"]);
  });

  it("names each artist once", () => {
    expect(splitArtists(["Sleep Token", "sleep token"])).toEqual(["Sleep Token"]);
  });

  it("drops the brackets a guest credit is often wrapped in", () => {
    expect(splitArtists(["Ali Gatie (feat. Someone)"])).toEqual(["Ali Gatie", "Someone"]);
  });

  it("credits nobody where nothing was tagged", () => {
    expect(splitArtists(["", "  "])).toEqual([]);
  });

  it("finishes at once on an artist padded with thousands of spaces", () => {
    const started = performance.now();

    splitArtists([`a${" ".repeat(50_000)}b`]);

    expect(performance.now() - started).toBeLessThan(500);
  });

  it("splits on an ampersand where the library says one is between two artists", () => {
    expect(splitArtists(["Artist A & Artist B"], "ampersands")).toEqual(["Artist A", "Artist B"]);
  });

  it("keeps a comma inside a name unless the library splits on commas too", () => {
    expect(splitArtists(["Artist A, Artist B & Artist C"], "ampersands")).toEqual([
      "Artist A, Artist B",
      "Artist C",
    ]);
    expect(splitArtists(["Artist A, Artist B & Artist C"], "ampersandsAndCommas")).toEqual([
      "Artist A",
      "Artist B",
      "Artist C",
    ]);
  });

  it("leaves an ampersand with no space around it alone, as in a name such as AC&DC", () => {
    expect(splitArtists(["A&B"], "ampersands")).toEqual(["A&B"]);
  });

  it("finishes at once on a padded artist when splitting on commas too", () => {
    const started = performance.now();

    splitArtists([`a${" ".repeat(50_000)},b`, `a${" ".repeat(50_000)}&`], "ampersandsAndCommas");

    expect(performance.now() - started).toBeLessThan(500);
  });
});
