import { renderHook } from "@testing-library/react-native";
import { useIsOnTop } from "./useIsOnTop";

describe("useIsOnTop", () => {
  it("counts a page that is not in a stack as on top", async () => {
    const { result } = await renderHook(() => useIsOnTop());

    expect(result.current).toBe(true);
  });
});
