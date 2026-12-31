import { render } from "@testing-library/react-native";
import { hasLiquidGlass } from "@ValenceMobile/platform/hasLiquidGlass";
import { theDrawnRoot } from "@ValenceMobile/testing/theDrawnRoot";
import { AirPlayButton } from "@ValenceMobile/components/AirPlayButton/AirPlayButton";

jest.mock("@ValenceMobile/platform/hasLiquidGlass", () => ({
  hasLiquidGlass: jest.fn(() => false),
}));

beforeEach(() => {
  jest.mocked(hasLiquidGlass).mockReset().mockReturnValue(false);
});

const glassIn = () => theDrawnRoot().queryAll((node) => node.props.roundness === 20);

describe("AirPlayButton", () => {
  it("leaves the glass out where a circle is drawn around it, so there is one circle and not two", async () => {
    jest.mocked(hasLiquidGlass).mockReturnValue(true);
    const drawn = await render(<AirPlayButton isBare />);

    expect(glassIn()).toHaveLength(0);
    expect(drawn.getByLabelText("Play on another device")).toBeTruthy();
  });
});
