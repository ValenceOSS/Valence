import { render } from "@testing-library/react-native";
import { ABadgeRow } from "@ValenceMobile/components/ABadgeRow/ABadgeRow";

describe("ABadgeRow", () => {
  it("draws nothing where there is nothing to say", async () => {
    const drawn = await render(<ABadgeRow badges={[]} />);

    expect(drawn.toJSON()).toBeNull();
  });
});
