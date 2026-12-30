import { act, render } from "@testing-library/react-native";
import { StartedFrom } from "@ValenceTv/screens/Player/components/StartedFrom/StartedFrom";

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe("StartedFrom", () => {
  it("goes away by itself once it has been read", async () => {
    const drawn = await render(<StartedFrom label="Dan’s iPhone" />);

    await act(async () => {
      jest.advanceTimersByTime(10_000);
      await Promise.resolve();
    });

    expect(drawn.queryByText("Started from Dan’s iPhone")).toBeNull();
  });
});
