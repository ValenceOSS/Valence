import { AccessibilityInfo, Animated } from "react-native";
import { act, render } from "@testing-library/react-native";
import { ShelfSkeleton } from "@ValenceTv/screens/Account/components/ShelfSkeleton/ShelfSkeleton";
import { ShowsThePane } from "@ValenceTv/screens/Account/ShowsThePane";

const aBreath = () => {
  const start = jest.fn();
  const stop = jest.fn();
  const loop = jest.spyOn(Animated, "loop").mockReturnValue({ start, stop, reset: jest.fn() });

  return { loop, start, stop };
};

const settles = () =>
  act(async () => {
    await Promise.resolve();
  });

beforeEach(() => {
  jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockResolvedValue(false);
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe("ShelfSkeleton", () => {
  it("breathes while its page is showing, and stops once it goes", async () => {
    const breath = aBreath();
    const drawn = await render(<ShelfSkeleton width={180} height={270} />);

    await settles();

    expect(breath.start).toHaveBeenCalledTimes(1);

    await drawn.unmount();

    expect(breath.stop).toHaveBeenCalledTimes(1);
  });

  it("keeps still while its page is out of sight", async () => {
    const breath = aBreath();

    await render(
      <ShowsThePane value={false}>
        <ShelfSkeleton width={180} height={270} />
      </ShowsThePane>,
    );
    await settles();

    expect(breath.loop).not.toHaveBeenCalled();
  });

  it("keeps still for somebody who has asked for less motion", async () => {
    jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockResolvedValue(true);
    const breath = aBreath();

    await render(<ShelfSkeleton width={180} height={270} />);
    await settles();

    expect(breath.loop).not.toHaveBeenCalled();
  });
});
