import { act, renderHook } from "@testing-library/react-native";
import { useAnimatedRef } from "react-native-reanimated";
import { MARK_TAG } from "@ValenceMobile/carrying/MARK_TAG";
import { THE_CARRIED } from "@ValenceMobile/carrying/THE_CARRIED";
import { useShowsHere } from "@ValenceMobile/carrying/useShowsHere";

describe("useShowsHere", () => {
  it("shows a thing in a place once it is that place’s turn, and no longer once it goes", async () => {
    const at = (await renderHook(() => useAnimatedRef())).result.current;
    const id = THE_CARRIED.nameAPlace();
    const { result } = await renderHook(() => useShowsHere(MARK_TAG, id));

    expect(result.current).toBe(false);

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

    expect(result.current).toBe(true);

    await act(() => {
      THE_CARRIED.leave(id);
    });

    expect(result.current).toBe(false);
  });

  it("shows nothing in a place while another place has it", async () => {
    const at = (await renderHook(() => useAnimatedRef())).result.current;
    const first = THE_CARRIED.nameAPlace();
    const second = THE_CARRIED.nameAPlace();
    const place = {
      tag: MARK_TAG,
      at,
      draws: () => null,
      adds: null,
      isReady: true,
      isDrawn: true,
    };
    const { result } = await renderHook(() => useShowsHere(MARK_TAG, second));

    await act(() => {
      THE_CARRIED.join(first, place);
      THE_CARRIED.join(second, place);
    });

    expect(result.current).toBe(false);

    await act(() => {
      THE_CARRIED.leave(first);
      THE_CARRIED.leave(second);
    });
  });
});
