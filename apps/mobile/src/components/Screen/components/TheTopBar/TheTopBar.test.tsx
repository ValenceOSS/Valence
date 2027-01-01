import { Animated } from "react-native";
import { render } from "@testing-library/react-native";
import { CLOCK_LINE } from "@ValenceMobile/platform/CLOCK_LINE";
import { TheTopBar } from "@ValenceMobile/components/Screen/components/TheTopBar/TheTopBar";

const CLOCK_TAKES = 120;

const HALF_THE_BAR = 26;

describe("TheTopBar", () => {
  it("names the page once it has scrolled past its head", async () => {
    const drawn = await render(
      <TheTopBar
        over={{ current: null }}
        title="Arrival"
        scrolled={new Animated.Value(200)}
        from={100}
        isPast
      />,
    );

    expect(drawn.getByText("Arrival")).toBeTruthy();
  });

  it("names the page in the clock’s row, short of the clock, where the clock sits at the right", async () => {
    const drawn = await render(
      <TheTopBar
        over={{ current: null }}
        title="Arrival"
        scrolled={new Animated.Value(200)}
        from={100}
        isPast
        clockTakes={CLOCK_TAKES}
      />,
    );

    expect(drawn.getByText("Arrival").parent).toHaveStyle({
      right: CLOCK_TAKES + 12,
      top: CLOCK_LINE - HALF_THE_BAR,
    });
  });
});
