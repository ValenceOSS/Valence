import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { coverPage, forgetPageCovers } from "@ValenceUI/pageCover";
import { useIsPageCovered } from "@ValenceUI/useIsPageCovered";

afterEach(() => {
  forgetPageCovers();
});

describe("useIsPageCovered", () => {
  it("notices something standing over the page", () => {
    const { result } = renderHook(() => useIsPageCovered());

    act(() => {
      coverPage();
    });

    expect(result.current).toBe(true);
  });

  it("notices it standing down again", () => {
    const { result } = renderHook(() => useIsPageCovered());

    let uncover = (): void => {};

    act(() => {
      uncover = coverPage();
    });

    act(() => {
      uncover();
    });

    expect(result.current).toBe(false);
  });
});
