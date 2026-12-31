import { render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";
import { z } from "zod";
import { APinBox } from "@ValenceMobile/components/APinEntry/components/APinBoxes/components/APinBox/APinBox";

const SHOWS = { at: 0, isLit: false, isWrong: false, isAccepted: false, isStill: false };

const DotSchema = z.object({ width: z.literal(12) });

/**
 * The dot drawn inside the box.
 *
 * @returns The dot.
 */
const theDot = () => {
  const [dot] =
    screen.root?.queryAll(
      (node) => DotSchema.safeParse(StyleSheet.flatten(node.props.style)).success,
    ) ?? [];

  if (dot === undefined) {
    throw new Error("There is no dot in the box.");
  }

  return dot;
};

describe("APinBox", () => {
  it("fades its dot without growing it for somebody who asked for less motion", async () => {
    await render(<APinBox {...SHOWS} isFilled={false} isStill />);

    expect(theDot()).toHaveStyle({ opacity: 0, transform: [{ scale: 1 }] });
  });
});
