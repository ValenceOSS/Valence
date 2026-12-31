import { describe, expect, it } from "vitest";
import { MOST_FOUND, SearchAnswerSchema } from "@ValenceSDK/downloadClients/SearchAnswerSchema";

const aFound = (ref: string) => ({ ref, title: ref });

describe("SearchAnswerSchema", () => {
  it("reads what a client found, filling in what it did not say", () => {
    expect(SearchAnswerSchema.parse({ releases: [aFound("user/Homogenic")] })).toEqual({
      releases: [
        {
          ref: "user/Homogenic",
          title: "user/Homogenic",
          sizeBytes: null,
          files: null,
          sources: null,
        },
      ],
    });
  });

  it("refuses more than a search may hand back, and reads a refusal", () => {
    expect(
      SearchAnswerSchema.safeParse({
        releases: Array.from({ length: MOST_FOUND + 1 }, (_, at) => aFound(at.toString())),
      }).success,
    ).toBe(false);
    expect(SearchAnswerSchema.parse({ refused: { reason: "notSetUp" } })).toEqual({
      refused: { reason: "notSetUp", message: null },
    });
  });
});
