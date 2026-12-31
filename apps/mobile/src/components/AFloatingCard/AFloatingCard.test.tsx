import { Text } from "react-native";
import { render } from "@testing-library/react-native";
import { AFloatingCard } from "@ValenceMobile/components/AFloatingCard/AFloatingCard";

describe("AFloatingCard", () => {
  it("draws nothing until it is out", async () => {
    const drawn = await render(
      <AFloatingCard isOpen={false} title="Pick your face" onClose={jest.fn()}>
        <Text>Faces</Text>
      </AFloatingCard>,
    );

    expect(drawn.queryByText("Faces")).toBeNull();
  });
});
