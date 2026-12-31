import { render, screen } from "@testing-library/react-native";
import { Text } from "react-native";
import { AFaceChoice } from "@ValenceMobile/components/AFaceEditor/components/AFaceChoice/AFaceChoice";

describe("AFaceChoice", () => {
  it("shows an empty circle while it cannot be chosen", async () => {
    await render(
      <AFaceChoice label="Noir" name="Noir" isChosen={false} isDisabled onChoose={jest.fn()}>
        <Text>face</Text>
      </AFaceChoice>,
    );

    expect(screen.queryByText("face")).toBeNull();
  });
});
