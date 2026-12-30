import { Text } from "react-native";
import { fireEvent, render } from "@testing-library/react-native";
import { FadesFocus } from "@ValenceTv/components/Focusable/FadesFocus";
import { Focusable } from "@ValenceTv/components/Focusable/Focusable";

describe("FadesFocus", () => {
  it("draws what is inside a control both ways where focus fades, the lit one kept from VoiceOver", async () => {
    const drawn = await render(
      <FadesFocus value>
        <Focusable label="Arrival">
          {(isFocused) => <Text>{isFocused ? "Lit" : "Quiet"}</Text>}
        </Focusable>
      </FadesFocus>,
    );

    expect(drawn.getByText("Quiet")).toBeTruthy();
    expect(drawn.queryByText("Lit")).toBeNull();
    expect(drawn.getByText("Lit", { includeHiddenElements: true })).toBeTruthy();

    await fireEvent(drawn.getByRole("button", { name: "Arrival" }), "focus");

    expect(drawn.getByText("Quiet")).toBeTruthy();
  });
});
