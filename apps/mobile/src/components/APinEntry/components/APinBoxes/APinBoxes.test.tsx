import { act, render, screen, waitFor } from "@testing-library/react-native";
import { z } from "zod";
import { usePrefersStillness } from "@ValenceNative/motion/usePrefersStillness";
import { APinBoxes } from "@ValenceMobile/components/APinEntry/components/APinBoxes/APinBoxes";

jest.mock("@ValenceNative/motion/usePrefersStillness", () => ({
  usePrefersStillness: jest.fn(() => false),
}));

const ShakenSchema = z.object({
  value: z.object({ transform: z.array(z.object({ translateX: z.number() })) }),
});

/**
 * How far the row is moved to one side, as its animation has it now.
 *
 * @returns How far.
 */
const howFarShaken = () =>
  ShakenSchema.parse(screen.root?.props.jestAnimatedStyle).value.transform[0]?.translateX ?? 0;

/**
 * Lets a moment go by, as long as a shake would take to be seen.
 */
const aMomentPasses = async () => {
  await act(async () => {
    await new Promise<void>((resolve) => {
      setTimeout(resolve, 120);
    });
  });
};

beforeEach(() => {
  jest.mocked(usePrefersStillness).mockReturnValue(false);
});

describe("APinBoxes", () => {
  it("is passed over by a screen reader, which reads the pad instead", async () => {
    await render(<APinBoxes typed={1} isWrong={false} isAccepted={false} wrongs={0} />);

    expect(screen.root?.props.accessibilityElementsHidden).toBe(true);
    expect(screen.root?.props.importantForAccessibility).toBe("no-hide-descendants");
  });

  it("stays still where no PIN has been wrong yet", async () => {
    await render(<APinBoxes typed={4} isWrong isAccepted={false} wrongs={0} />);
    await aMomentPasses();

    expect(howFarShaken()).toBe(0);
  });

  it("shakes from side to side once a PIN is wrong", async () => {
    const drawn = await render(
      <APinBoxes typed={4} isWrong={false} isAccepted={false} wrongs={0} />,
    );

    await drawn.rerender(<APinBoxes typed={4} isWrong isAccepted={false} wrongs={1} />);

    await waitFor(() => {
      expect(howFarShaken()).not.toBe(0);
    });
  });

  it("does not shake for somebody who asked for less motion", async () => {
    jest.mocked(usePrefersStillness).mockReturnValue(true);

    const drawn = await render(
      <APinBoxes typed={4} isWrong={false} isAccepted={false} wrongs={0} />,
    );

    await drawn.rerender(<APinBoxes typed={4} isWrong isAccepted={false} wrongs={1} />);
    await aMomentPasses();

    expect(howFarShaken()).toBe(0);
  });
});
