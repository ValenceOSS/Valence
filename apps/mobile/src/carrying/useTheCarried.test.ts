import { act, renderHook } from "@testing-library/react-native";
import { useAnimatedRef } from "react-native-reanimated";
import { MARK_TAG } from "@ValenceMobile/carrying/MARK_TAG";
import { THE_CARRIED } from "@ValenceMobile/carrying/THE_CARRIED";
import { useTheCarried } from "@ValenceMobile/carrying/useTheCarried";

describe("useTheCarried", () => {
  it("follows which place shows each thing as places come and go", async () => {
    const at = (await renderHook(() => useAnimatedRef())).result.current;
    const id = THE_CARRIED.nameAPlace();
    const { result } = await renderHook(() => useTheCarried());

    await act(() => {
      THE_CARRIED.join(id, {
        tag: MARK_TAG,
        at,
        draws: () => null,
        adds: null,
        isReady: true,
        isDrawn: true,
      });
    });

    expect(result.current.holders.get(MARK_TAG)).toBe(id);
    expect(result.current.places.has(id)).toBe(true);

    await act(() => {
      THE_CARRIED.leave(id);
    });

    expect(result.current.holders.has(MARK_TAG)).toBe(false);
  });
});
