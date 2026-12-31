import { describe, expect, it } from "vitest";
import { toMessage } from "@ValenceI18n/toMessage";
import { wordsFor } from "@ValenceI18n/wordsFor";

describe("wordsFor", () => {
  it("keeps words and numbers, and writes any message inside it as words", () => {
    expect(
      wordsFor({ name: "NZBGet", status: 500, why: toMessage("common.noReasonGiven") }, (inner) =>
        inner.message.toUpperCase(),
      ),
    ).toEqual({ name: "NZBGet", status: 500, why: "NO REASON GIVEN" });
  });
});
