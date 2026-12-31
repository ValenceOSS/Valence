import { afterEach, describe, expect, it, vi } from "vitest";
import { coverPage } from "@ValenceLabs/core/functions/coverPage";
import { forgetPageCovers } from "@ValenceLabs/core/functions/forgetPageCovers";
import { watchPageCover } from "@ValenceLabs/core/functions/watchPageCover";

afterEach(forgetPageCovers);

describe("watchPageCover", () => {
  it("tells whoever is watching when the page is covered and uncovered", () => {
    const tell = vi.fn();
    const stop = watchPageCover(tell);

    coverPage()();
    expect(tell).toHaveBeenCalledTimes(2);

    stop();
    coverPage();
    expect(tell).toHaveBeenCalledTimes(2);
  });
});
