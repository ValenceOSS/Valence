import { render } from "@testing-library/react-native";
import { ATintedGround } from "@ValenceMobile/components/ATintedGround/ATintedGround";

describe("ATintedGround", () => {
  it("draws the tint without taking a press", async () => {
    const drawn = await render(<ATintedGround tint="rgb(20, 40, 30)" />);

    expect(drawn.toJSON()).toHaveProp("pointerEvents", "none");
  });
});
