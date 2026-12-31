import { describe, expect, it } from "vitest";
import { metadataOf } from "@ValenceKodi/metadataOf";

describe("metadataOf", () => {
  it("writes one element for each language, its text escaped", () => {
    expect(
      metadataOf(
        "summary",
        new Map([
          ["en_GB", "Films & shows"],
          ["fr_FR", "Films et séries"],
        ]),
      ),
    ).toBe(
      [
        '        <summary lang="en_GB">Films &amp; shows</summary>',
        '        <summary lang="fr_FR">Films et séries</summary>',
      ].join("\n"),
    );
  });
});
