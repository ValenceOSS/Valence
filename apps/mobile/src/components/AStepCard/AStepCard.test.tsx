import { render } from "@testing-library/react-native";
import { Text } from "react-native";
import { AStepCard } from "@ValenceMobile/components/AStepCard/AStepCard";

describe("AStepCard", () => {
  it("draws its card in place where the step has arrived already", async () => {
    const drawn = await render(
      <AStepCard isArrived>
        <Text>Who is watching?</Text>
      </AStepCard>,
    );

    expect(drawn.getByText("Who is watching?").parent).toHaveStyle({ opacity: 1 });
  });
});
