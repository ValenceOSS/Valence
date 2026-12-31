import { describe, expect, it } from "vitest";
import { scoreAudiobookMatch } from "@ValenceServer/books/matching/scoreAudiobookMatch";
import type { AudiobookMatch } from "@ValenceContracts/schemas/AudiobookMatch";

const MATCH: AudiobookMatch = {
  source: "audible",
  id: "B000000001",
  asin: "B000000001",
  title: "The Long Way Home",
  subtitle: null,
  authors: ["Ada Writer"],
  narrators: ["Sam Reader"],
  series: null,
  year: 2020,
  runtimeSeconds: 36_000,
  language: "English",
  publisher: null,
  coverUrl: null,
  isAbridged: false,
};

const SUBJECT = {
  title: "Long Way Home (Unabridged)",
  authors: ["Ada Writer"],
  narrators: ["Sam Reader"],
  seconds: 36_100,
  asin: null,
};

describe("scoreAudiobookMatch", () => {
  it("is certain of the same ASIN, whatever else differs", () => {
    expect(scoreAudiobookMatch({ ...SUBJECT, title: "Other", asin: "B000000001" }, MATCH)).toBe(
      100,
    );
  });

  it("scores a recording that agrees in title, people and length almost certain", () => {
    expect(scoreAudiobookMatch(SUBJECT, MATCH)).toBe(99);
  });

  it("counts a length far from the files against a recording", () => {
    expect(scoreAudiobookMatch(SUBJECT, { ...MATCH, runtimeSeconds: 20_000 })).toBeLessThan(85);
  });

  it("counts another narrator against a recording, and an abridged one more so", () => {
    const other = scoreAudiobookMatch(SUBJECT, { ...MATCH, narrators: ["Someone Else"] });

    expect(other).toBeLessThan(99);
    expect(scoreAudiobookMatch(SUBJECT, { ...MATCH, isAbridged: true })).toBeLessThan(99);
  });

  it("gives nothing to a recording of another book", () => {
    expect(scoreAudiobookMatch(SUBJECT, { ...MATCH, title: "Completely Different" })).toBeLessThan(
      50,
    );
  });

  it("takes a shared surname as part of a match", () => {
    expect(scoreAudiobookMatch({ ...SUBJECT, authors: ["A. Writer"] }, MATCH)).toBeGreaterThan(
      scoreAudiobookMatch({ ...SUBJECT, authors: ["Nobody"] }, MATCH),
    );
  });
});
