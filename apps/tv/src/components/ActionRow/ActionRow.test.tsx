import { render } from "@testing-library/react-native";
import { Play } from "@keyline-icons/react-native";
import { ActionRow } from "@ValenceTv/components/ActionRow/ActionRow";

describe("ActionRow", () => {
  it("says more after its label where there is more to say", async () => {
    const drawn = await render(<ActionRow label="720p" detail="1.4 Mbps" onPress={jest.fn()} />);

    expect(drawn.getByText("1.4 Mbps")).toBeTruthy();
    expect(drawn.getByRole("button", { name: "720p, 1.4 Mbps" })).toBeTruthy();
  });

  it("is passed by where it is not to be pressed", async () => {
    const drawn = await render(<ActionRow label="720p" onPress={jest.fn()} isDisabled />);

    expect(drawn.getByRole("button", { name: "720p" })).toBeDisabled();
  });

  it("asks for the remote when it is where the page starts", async () => {
    const drawn = await render(
      <ActionRow
        label="Resume"
        icon={Play}
        watchedFraction={0.4}
        hasPreferredFocus
        onPress={jest.fn()}
      />,
    );

    expect(drawn.getByRole("button", { name: "Resume" })).toHaveProp("hasTVPreferredFocus", true);
  });
});
