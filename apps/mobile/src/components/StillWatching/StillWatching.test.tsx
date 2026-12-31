import { act, render, userEvent } from "@testing-library/react-native";
import { CacheScope } from "@ValenceClient/testing/CacheScope";
import { StillWatching } from "@ValenceMobile/components/StillWatching/StillWatching";

afterEach(() => {
  jest.useRealTimers();
});

describe("StillWatching", () => {
  it("says what would play, so the answer is about something", async () => {
    const drawn = await render(
      <StillWatching
        upNext="Pilot"
        secondsToAnswer={90}
        onCarryOn={jest.fn()}
        onStop={jest.fn()}
      />,
      { wrapper: CacheScope },
    );

    expect(drawn.getByText(/Pilot is up next/u)).toBeTruthy();
  });

  it("stops when they say so", async () => {
    const onStop = jest.fn();
    const drawn = await render(
      <StillWatching upNext="Pilot" secondsToAnswer={90} onCarryOn={jest.fn()} onStop={onStop} />,
      { wrapper: CacheScope },
    );

    await userEvent.press(drawn.getByText("Stop"));

    expect(onStop).toHaveBeenCalled();
  });

  it("counts down how long is left to answer", async () => {
    jest.useFakeTimers({ doNotFake: ["nextTick", "queueMicrotask"] });

    const drawn = await render(
      <StillWatching upNext="Pilot" secondsToAnswer={5} onCarryOn={jest.fn()} onStop={jest.fn()} />,
      { wrapper: CacheScope },
    );

    await act(() => {
      jest.advanceTimersByTime(2000);
    });

    expect(drawn.getByText("Stopping in 3 seconds.")).toBeTruthy();
  });

  it("takes nobody answering as a no", async () => {
    jest.useFakeTimers({ doNotFake: ["nextTick", "queueMicrotask"] });

    const onStop = jest.fn();

    await render(
      <StillWatching upNext="Pilot" secondsToAnswer={3} onCarryOn={jest.fn()} onStop={onStop} />,
      { wrapper: CacheScope },
    );

    await act(() => {
      jest.advanceTimersByTime(4000);
    });

    expect(onStop).toHaveBeenCalled();
  });
});
