import { render } from "@testing-library/react-native";
import { StatsTile } from "@ValenceTv/screens/Player/components/StreamStats/components/StatsTile/StatsTile";

describe("StatsTile", () => {
  it("draws a quiet dash for a figure not known yet", async () => {
    const drawn = await render(<StatsTile label="Mode" value={null} />);

    expect(drawn.getByText("—")).toBeTruthy();
  });
});
