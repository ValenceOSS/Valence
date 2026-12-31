import { render } from "@testing-library/react-native";
import { ASheetChoice } from "@ValenceMobile/components/ASheetChoice/ASheetChoice";

describe("ASheetChoice", () => {
  it("is marked where it is the one chosen", async () => {
    const drawn = await render(<ASheetChoice label="Off" isChosen onPress={jest.fn()} />);

    expect(drawn.getByRole("button", { name: "Off" })).toBeSelected();
  });
});
