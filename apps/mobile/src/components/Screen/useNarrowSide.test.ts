import { renderHook } from "@testing-library/react-native";
import { holdAWindowOf } from "@ValenceMobile/testing/holdAWindowOf";
import { useNarrowSide } from "@ValenceMobile/components/Screen/useNarrowSide";

afterEach(() => {
  jest.restoreAllMocks();
});

describe("useNarrowSide", () => {
  it("keeps the screen’s own margin on a phone", async () => {
    holdAWindowOf(393, 852);

    const { result } = await renderHook(() => useNarrowSide());

    expect(result.current).toBe(20);
  });

  it("keeps the page to about a phone’s width in the middle of anything wider", async () => {
    holdAWindowOf(1024, 1366);

    const { result } = await renderHook(() => useNarrowSide());

    expect(result.current).toBe(272);
  });
});
