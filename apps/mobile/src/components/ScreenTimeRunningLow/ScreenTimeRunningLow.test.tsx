import { AccessibilityInfo } from "react-native";
import { act, render } from "@testing-library/react-native";
import { ScreenTimeRunningLow } from "@ValenceMobile/components/ScreenTimeRunningLow/ScreenTimeRunningLow";

afterEach(() => {
  jest.useRealTimers();
});

describe("ScreenTimeRunningLow", () => {
  it("says it aloud to a screen reader as it appears, once", async () => {
    const announced = jest
      .spyOn(AccessibilityInfo, "announceForAccessibility")
      .mockImplementation(() => undefined);

    const drawn = await render(<ScreenTimeRunningLow onGone={jest.fn()} />);

    expect(announced).toHaveBeenCalledWith("Five minutes of screen time left");

    const saidSoFar = announced.mock.calls.length;

    await drawn.rerender(<ScreenTimeRunningLow onGone={jest.fn()} />);

    expect(announced).toHaveBeenCalledTimes(saidSoFar);

    announced.mockRestore();
  });

  it("goes by itself once it has been up long enough to read", async () => {
    jest.useFakeTimers({ doNotFake: ["nextTick", "queueMicrotask"] });

    const onGone = jest.fn();

    await render(<ScreenTimeRunningLow onGone={onGone} />);

    expect(onGone).not.toHaveBeenCalled();

    await act(() => {
      jest.advanceTimersByTime(10_000);
    });

    expect(onGone).toHaveBeenCalled();
  });
});
