import { describe, expect, it } from "vitest";
import { pickConfidentMatch } from "@ValenceServer/books/matching/pickConfidentMatch";
import type { AudiobookMatch } from "@ValenceContracts/schemas/AudiobookMatch";

const MATCH: AudiobookMatch = {
  source: "audible",
  id: "one",
  asin: null,
  title: "The Long Way Home",
  subtitle: null,
  authors: ["Ada Writer"],
  narrators: ["Sam Reader"],
  series: null,
  year: 2020,
  runtimeSeconds: 36_000,
  language: null,
  publisher: null,
  coverUrl: null,
  isAbridged: false,
};

const SUBJECT = {
  title: "The Long Way Home",
  authors: ["Ada Writer"],
  narrators: ["Sam Reader"],
  seconds: 36_000,
  asin: null,
};

describe("pickConfidentMatch", () => {
  it("is sure of one recording that clearly fits", () => {
    expect(
      pickConfidentMatch(SUBJECT, [MATCH, { ...MATCH, id: "two", title: "Something Else" }]),
    ).toMatchObject({ match: { id: "one" }, isSure: true });
  });

  it("is not sure between two narrations where the book does not say who reads it", () => {
    expect(
      pickConfidentMatch({ ...SUBJECT, narrators: [] }, [
        MATCH,
        { ...MATCH, id: "two", narrators: ["Other Voice"] },
      ]),
    ).toMatchObject({ isSure: false });
  });

  it("is sure of the narration whose reader the book names", () => {
    expect(
      pickConfidentMatch(SUBJECT, [{ ...MATCH, id: "two", narrators: ["Other Voice"] }, MATCH]),
    ).toMatchObject({ match: { id: "one" }, isSure: true });
  });

  it("is not sure of a poor fit", () => {
    expect(
      pickConfidentMatch(SUBJECT, [{ ...MATCH, title: "Long Way", authors: ["Nobody"] }])?.isSure,
    ).toBe(false);
  });

  it("finds nothing among nothing", () => {
    expect(pickConfidentMatch(SUBJECT, [])).toBeNull();
  });

  it("finds nothing among recordings that share no word of the title", () => {
    expect(
      pickConfidentMatch(SUBJECT, [{ ...MATCH, title: "Something Else Entirely" }]),
    ).toBeNull();
  });
});
