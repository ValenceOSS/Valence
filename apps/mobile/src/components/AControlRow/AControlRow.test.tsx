import { render } from "@testing-library/react-native";
import { AControlRow } from "@ValenceMobile/components/AControlRow/AControlRow";

describe("AControlRow", () => {
  it("names its switch for anybody who cannot see the row, and shows whether it is on", async () => {
    const drawn = await render(
      <AControlRow
        title="Requests"
        detail="Ask for things to be added"
        label="Let Sam ask for things"
        isOn={false}
        onToggle={jest.fn()}
      />,
    );

    expect(
      drawn.getByRole("switch", { name: "Let Sam ask for things", checked: false }),
    ).toBeTruthy();
  });
});
