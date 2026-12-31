import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { coverPage } from "@ValenceLabs/core/functions/coverPage";
import { forgetPageCovers } from "@ValenceLabs/core/functions/forgetPageCovers";
import { useIsPageCovered } from "@ValenceScreens/visibility/useIsPageCovered";

afterEach(forgetPageCovers);

describe("useIsPageCovered", () => {
  it("is uncovered with nothing over the page, and covered once a dialog lies over it", () => {
    const { result } = renderHook(() => useIsPageCovered());
    expect(result.current).toBe(false);

    let uncover = () => {};
    act(() => {
      uncover = coverPage();
    });
    expect(result.current).toBe(true);

    act(() => {
      uncover();
    });
    expect(result.current).toBe(false);
  });
});
