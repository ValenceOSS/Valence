import { AccessibilityInfo } from "react-native";
import { render, waitFor } from "@testing-library/react-native";
import { TheNextEpisode } from "@ValenceMobile/components/Watching/components/TheNextEpisode/TheNextEpisode";

const OFFER = { secondsLeft: 21.4, counted: 0.4 };

describe("TheNextEpisode", () => {
  it("writes out the seconds left for somebody who asked for less motion", async () => {
    jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockResolvedValue(true);

    const drawn = await render(
      <TheNextEpisode offer={OFFER} isCounting onPlay={jest.fn()} onWatchCredits={jest.fn()} />,
    );

    await waitFor(() => {
      expect(drawn.getByText("Starts in 22 seconds")).toBeTruthy();
    });
  });

  it("counts nothing down where the next episode will not start on its own", async () => {
    jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockResolvedValue(true);

    const drawn = await render(
      <TheNextEpisode
        offer={OFFER}
        isCounting={false}
        onPlay={jest.fn()}
        onWatchCredits={jest.fn()}
      />,
    );

    expect(drawn.queryByText(/Starts in/)).toBeNull();
  });
});
