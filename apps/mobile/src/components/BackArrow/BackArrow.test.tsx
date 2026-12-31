import { render } from "@testing-library/react-native";
import { BackArrow } from "@ValenceMobile/components/BackArrow/BackArrow";

describe("BackArrow", () => {
  it("says close, pointing down, on a page that rose from below", async () => {
    const drawn = await render(<BackArrow onBack={jest.fn()} pointsDown />);

    expect(drawn.getByRole("button", { name: "Close" })).toBeTruthy();
  });
});
