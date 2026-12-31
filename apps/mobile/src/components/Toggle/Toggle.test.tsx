import { render } from "@testing-library/react-native";
import { Toggle } from "@ValenceMobile/components/Toggle/Toggle";

describe("Toggle", () => {
  it("shows whether it is on", async () => {
    const drawn = await render(<Toggle label="Season 1" isOn onToggle={jest.fn()} />);

    expect(drawn.getByRole("switch", { name: "Season 1", checked: true })).toBeTruthy();
  });
});
