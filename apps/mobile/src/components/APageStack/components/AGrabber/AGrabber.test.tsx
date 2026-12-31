import { render } from "@testing-library/react-native";
import { AGrabber } from "@ValenceMobile/components/APageStack/components/AGrabber/AGrabber";

describe("AGrabber", () => {
  it("draws a pill that takes no touches, so the card beneath can still be dragged", async () => {
    const drawn = await render(<AGrabber />);
    const pill = drawn.toJSON();

    expect(pill).not.toBeNull();
    expect(pill !== null && !Array.isArray(pill) ? pill.props.pointerEvents : null).toBe("none");
  });
});
