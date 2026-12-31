import { render } from "@testing-library/react-native";
import { ASoundSwitch } from "@ValenceMobile/components/ASoundSwitch/ASoundSwitch";

describe("ASoundSwitch", () => {
  it("says what pressing it will do", async () => {
    const muted = await render(<ASoundSwitch isMuted onToggle={jest.fn()} />);
    const audible = await render(<ASoundSwitch isMuted={false} onToggle={jest.fn()} />);

    expect(muted.getByRole("button").props.accessibilityLabel).not.toBe(
      audible.getByRole("button").props.accessibilityLabel,
    );
  });
});
