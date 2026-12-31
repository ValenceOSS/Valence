import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { setFrontPlayer, useFrontPlayer } from "@ValenceScreens/listening/frontPlayer";

describe("frontPlayer", () => {
  it("says which player came to the front last, to everybody watching", () => {
    const { result } = renderHook(() => useFrontPlayer());

    act(() => {
      setFrontPlayer("audiobook");
    });

    expect(result.current).toBe("audiobook");

    act(() => {
      setFrontPlayer("music");
      setFrontPlayer("music");
    });

    expect(result.current).toBe("music");
  });
});
