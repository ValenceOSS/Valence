import { render, userEvent } from "@testing-library/react-native";
import { Animated } from "react-native";
import { TheControls } from "@ValenceMobile/components/Watching/components/TheControls/TheControls";
import type { TheControlsProps } from "@ValenceMobile/components/Watching/components/TheControls/TheControls.types";

const theControls = (overrides: Partial<TheControlsProps> = {}) => (
  <TheControls
    fade={new Animated.Value(1)}
    title="Arrival"
    year={2016}
    isPlaying
    at={251}
    runsFor={6960}
    buffered={900}
    trickplay={null}
    onPlayPause={jest.fn()}
    onSkip={jest.fn()}
    onSeek={jest.fn()}
    onTouched={jest.fn()}
    onClose={jest.fn()}
    onLock={jest.fn()}
    onPictureInPicture={jest.fn()}
    onSettings={jest.fn()}
    onStats={jest.fn()}
    {...overrides}
  />
);

describe("TheControls", () => {
  it("says how much is left, rather than making them do the sum", async () => {
    const drawn = await render(theControls());

    expect(drawn.getByText("1:51:49")).toBeTruthy();
  });

  it("offers to start it again while it is stopped", async () => {
    const drawn = await render(theControls({ isPlaying: false }));

    expect(drawn.getByLabelText("Play")).toBeTruthy();
    expect(drawn.queryByLabelText("Pause")).toBeNull();
  });

  it("says how far in they are as well as how much is left", async () => {
    const drawn = await render(theControls());

    expect(drawn.getByText("4:11")).toBeTruthy();
  });

  it("offers the next episode only where there is one", async () => {
    const onNext = jest.fn();
    const drawn = await render(theControls({ onNext }));

    await userEvent.press(drawn.getByLabelText("Next Episode"));

    expect(onNext).toHaveBeenCalled();
    expect((await render(theControls())).queryByLabelText("Next Episode")).toBeNull();
  });

  it("switches shuffling on and off, and says which", async () => {
    const onToggle = jest.fn();
    const off = await render(theControls({ shuffle: { isOn: false, onToggle } }));

    await userEvent.press(off.getByLabelText("Shuffle episodes"));

    expect(onToggle).toHaveBeenCalled();

    const on = await render(theControls({ shuffle: { isOn: true, onToggle } }));

    expect(on.getByRole("button", { name: "Stop shuffling", selected: true })).toBeTruthy();
    expect((await render(theControls())).queryByLabelText("Shuffle episodes")).toBeNull();
  });

  it("says where in the film the line stands, for anybody who cannot see it", async () => {
    const drawn = await render(theControls());

    expect(
      drawn.getByRole("adjustable", {
        name: "Seek through Arrival",
        value: { min: 0, max: 6960, now: 251 },
      }),
    ).toBeTruthy();
  });

  it("shows nothing of a film whose length is not known yet, rather than a broken line", async () => {
    const drawn = await render(theControls({ at: 0, runsFor: 0, buffered: 0 }));

    expect(drawn.getAllByText("0:00").length).toBeGreaterThan(0);
  });

  it("marks the intro and every chapter break along the line", async () => {
    const drawn = await render(
      theControls({
        segments: [{ kind: "intro", startSeconds: 0, endSeconds: 60, source: "fingerprint" }],
        chapters: [
          { title: "Opening", startSeconds: 0, endSeconds: 300 },
          { title: null, startSeconds: 300, endSeconds: 600 },
        ],
      }),
    );

    expect(drawn.getAllByTestId("slider-stretch")).toHaveLength(1);
    expect(drawn.getAllByTestId("slider-notch")).toHaveLength(1);
  });
});
