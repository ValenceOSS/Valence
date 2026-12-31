import { renderHook } from "@testing-library/react-native";
import { useAnimatedRef } from "react-native-reanimated";
import { whereIs } from "@ValenceMobile/carrying/whereIs";

/**
 * A reference to a view on screen that has been laid out in the box given.
 *
 * @param box - Where it is on screen.
 * @returns The reference.
 */
const laidOutAt = async (box: { x: number; y: number; width: number; height: number }) =>
  Object.assign((await renderHook(() => useAnimatedRef())).result.current, {
    current: { getBoundingClientRect: () => box },
  });

describe("whereIs", () => {
  it("says where a view is from the top left of the layer things are carried in", async () => {
    const view = await laidOutAt({ x: 40, y: 300, width: 80, height: 96 });
    const layer = await laidOutAt({ x: 10, y: 50, width: 393, height: 852 });

    expect(whereIs(view, layer)).toEqual({ x: 30, y: 250, width: 80, height: 96 });
  });

  it("says nothing where there is no layer yet", async () => {
    const view = await laidOutAt({ x: 40, y: 300, width: 80, height: 96 });

    expect(whereIs(view, null)).toBeNull();
  });

  it("says nothing for a view that is not on screen", async () => {
    const { result } = await renderHook(() => useAnimatedRef());
    const layer = await laidOutAt({ x: 0, y: 0, width: 393, height: 852 });

    expect(whereIs(result.current, layer)).toBeNull();
  });

  it("says nothing for a view not laid out yet", async () => {
    const view = await laidOutAt({ x: 40, y: 300, width: 0, height: 0 });
    const layer = await laidOutAt({ x: 0, y: 0, width: 393, height: 852 });

    expect(whereIs(view, layer)).toBeNull();
  });
});
