import { render, waitFor } from "@testing-library/react-native";
import { ASplash } from "@ValenceMobile/components/ASplash/ASplash";

describe("ASplash", () => {
  it("says it has gone once everything has arrived and it has left, after the screen is ready", async () => {
    jest.useFakeTimers();
    const onGone = jest.fn();

    await render(<ASplash isReady isDark={false} onGone={onGone} />);

    await waitFor(
      () => {
        expect(onGone).toHaveBeenCalled();
      },
      { timeout: 15_000 },
    );
    jest.useRealTimers();
  });
});
