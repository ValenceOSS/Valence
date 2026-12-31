import { describe, expect, it } from "vitest";
import { coverPage } from "@ValenceLabs/core/functions/coverPage";
import { forgetPageCovers } from "@ValenceLabs/core/functions/forgetPageCovers";
import { isPageCovered } from "@ValenceLabs/core/functions/isPageCovered";

describe("forgetPageCovers", () => {
  it("uncovers the page however many covers stand", () => {
    coverPage();
    coverPage();

    forgetPageCovers();
    expect(isPageCovered()).toBe(false);
  });
});
