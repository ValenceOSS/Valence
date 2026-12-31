import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useCardInks } from "@ValenceScreens/music/useCardInks";

describe("useCardInks", () => {
  it("writes everything in light letters until there is a picture to read", () => {
    const { result } = renderHook(() => useCardInks(null));

    expect(result.current).toEqual({ mark: "light", badge: "light", name: "light" });
  });
});
