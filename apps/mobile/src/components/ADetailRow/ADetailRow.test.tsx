import { render } from "@testing-library/react-native";
import { ADetailRow } from "./ADetailRow";

describe("ADetailRow", () => {
  it("is not a button where it cannot be changed", async () => {
    const drawn = await render(<ADetailRow label="Budget" value="$25M" />);

    expect(drawn.queryByRole("button")).toBeNull();
  });
});
