import { afterEach, describe, expect, it } from "vitest";
import { coverPage } from "@ValenceLabs/core/functions/coverPage";
import { forgetPageCovers } from "@ValenceLabs/core/functions/forgetPageCovers";
import { isPageCovered } from "@ValenceLabs/core/functions/isPageCovered";

afterEach(forgetPageCovers);

describe("coverPage", () => {
  it("covers the page until told it has gone", () => {
    const standDown = coverPage();
    expect(isPageCovered()).toBe(true);

    standDown();
    expect(isPageCovered()).toBe(false);
  });

  it("keeps the page covered while a second cover still stands", () => {
    const first = coverPage();
    const second = coverPage();

    first();
    expect(isPageCovered()).toBe(true);

    second();
    expect(isPageCovered()).toBe(false);
  });

  it("stands down only once however often it is told", () => {
    const first = coverPage();
    coverPage();

    first();
    first();
    expect(isPageCovered()).toBe(true);
  });
});
