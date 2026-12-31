import { render, renderHook } from "@testing-library/react-native";
import { Text } from "react-native";
import { useAnimatedRef } from "react-native-reanimated";
import { MARK_TAG } from "@ValenceMobile/carrying/MARK_TAG";
import type { AFlight } from "@ValenceMobile/carrying/makeTheCarried.types";
import { ACarriedCopy } from "@ValenceMobile/components/TheCarrying/components/ACarriedCopy/ACarriedCopy";

/**
 * Draws Valence's mark.
 *
 * @returns What it draws.
 */
const drawsTheMark = () => <Text>Valence</Text>;

/**
 * Draws the side it is given, as what a place adds over the mark.
 *
 * @param side - How wide it is drawn.
 * @returns What it draws.
 */
const addsItsSide = (side: number) => <Text>{String(side)}</Text>;

const LIFTED: AFlight = {
  id: 1,
  tag: MARK_TAG,
  from: { x: 20, y: 100, width: 80, height: 80 },
  draws: drawsTheMark,
  leftFrom: 1,
  to: null,
  wasHeaded: false,
  isLanding: false,
  isLetGo: false,
};

describe("ACarriedCopy", () => {
  it("waits out of sight off the screen while its place shows it", async () => {
    const layer = (await renderHook(() => useAnimatedRef())).result.current;
    const drawn = await render(
      <ACarriedCopy
        tag={MARK_TAG}
        flight={null}
        landsOn={null}
        draws={drawsTheMark}
        to={null}
        adds={addsItsSide}
        layer={layer}
        isStill={false}
      />,
    );

    expect(drawn.getByText("Valence").parent?.parent).toHaveStyle({
      position: "absolute",
      left: -10000,
      opacity: 0,
    });
    expect(drawn.queryByText("80")).toBeNull();
  });

  it("shows itself exactly where its place was once it is lifted", async () => {
    const layer = (await renderHook(() => useAnimatedRef())).result.current;
    const drawn = await render(
      <ACarriedCopy
        tag={MARK_TAG}
        flight={LIFTED}
        landsOn={null}
        draws={drawsTheMark}
        to={null}
        adds={null}
        layer={layer}
        isStill={false}
      />,
    );

    expect(drawn.getByText("Valence").parent?.parent).toHaveStyle({
      position: "absolute",
      left: 20,
      top: 100,
      width: 80,
      height: 80,
    });
  });

  it("draws what the place it is going to adds over it, at the size it flies at", async () => {
    const layer = (await renderHook(() => useAnimatedRef())).result.current;
    const drawn = await render(
      <ACarriedCopy
        tag={MARK_TAG}
        flight={LIFTED}
        landsOn={null}
        draws={drawsTheMark}
        to={null}
        adds={addsItsSide}
        layer={layer}
        isStill
      />,
    );

    expect(drawn.getByText("80")).toBeTruthy();
  });
});
