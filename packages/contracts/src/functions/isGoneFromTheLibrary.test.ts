import { describe, expect, it } from "vitest";
import { verbatimMessage } from "@ValenceI18n/verbatimMessage";
import { toMessage } from "@ValenceI18n/toMessage";
import { isGoneFromTheLibrary } from "@ValenceContracts/functions/isGoneFromTheLibrary";

describe("isGoneFromTheLibrary", () => {
  it("tells what left the library from what could not be fetched", () => {
    const problem = toMessage("common.noLongerInTheLibrary");

    expect(isGoneFromTheLibrary({ state: "failed", problem })).toBe(true);
    expect(isGoneFromTheLibrary({ state: "failed", problem: verbatimMessage("No seeders") })).toBe(
      false,
    );
    expect(isGoneFromTheLibrary({ state: "failed", problem: null })).toBe(false);
    expect(isGoneFromTheLibrary({ state: "wanted", problem })).toBe(false);
  });
});
