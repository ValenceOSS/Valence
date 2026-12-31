import { describe, expect, it } from "vitest";
import { marksAnotherVersion } from "@ValenceCore/releases/marksAnotherVersion";

describe("marksAnotherVersion", () => {
  it("knows a remix, an edit, a live take and the like for another recording", () => {
    expect(
      ["(Radio Edit)", "[Live at Wembley]", "(Extended Mix)", "(Acoustic)", "(Demo)"].map(
        marksAnotherVersion,
      ),
    ).toEqual([true, true, true, true, true]);
  });

  it("knows them in the plural and the past, as a release of several names them", () => {
    expect(
      ["(Remixes)", "(Remixed)", "[Edits]", "(Demos)", "(Instrumentals)", "(Live Versions)"].map(
        marksAnotherVersion,
      ),
    ).toEqual([true, true, true, true, true, true]);
  });

  it("knows a remastered or album version for the same recording", () => {
    expect(
      ["(2011 Remastered Version)", "(Remaster Version)", "(Album Version)"].map(
        marksAnotherVersion,
      ),
    ).toEqual([false, false, false]);
  });

  it("knows a year, a remaster or a format for the same one", () => {
    expect(
      ["(1997)", "(2014 Remaster)", "[FLAC]", "(feat. Romanthony)"].map(marksAnotherVersion),
    ).toEqual([false, false, false, false]);
  });
});
