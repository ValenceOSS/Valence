import { act, render } from "@testing-library/react-native";
import { Hourglass } from "@keyline-icons/react-native";
import { CornerCard } from "@ValenceTv/components/CornerCard/CornerCard";

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe("CornerCard", () => {
  it("goes away by itself once it has been read", async () => {
    const drawn = await render(<CornerCard icon={Hourglass} says="Five minutes left" />);

    await act(async () => {
      jest.advanceTimersByTime(10_000);
      await Promise.resolve();
    });

    expect(drawn.queryByText("Five minutes left")).toBeNull();
  });
});
