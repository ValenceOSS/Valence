import { render } from "@testing-library/react-native";
import { AMusicTile } from "@ValenceMobile/components/AMusicTile/AMusicTile";

describe("AMusicTile", () => {
  it("wears a short word over the corner of a square cover, and none over a round one", async () => {
    const corner = { word: "#1", label: "Red Rising Saga, book 1" };
    const square = await render(
      <AMusicTile title="Red Rising" artwork={null} corner={corner} onPress={jest.fn()} />,
    );

    expect(square.getByText("#1")).toBeTruthy();
    expect(square.getByLabelText("Red Rising Saga, book 1")).toBeTruthy();
    expect(
      square.getByRole("button", { name: "Red Rising, Red Rising Saga, book 1" }),
    ).toBeTruthy();

    const round = await render(
      <AMusicTile title="Red Rising" artwork={null} corner={corner} isRound onPress={jest.fn()} />,
    );

    expect(round.queryByText("#1")).toBeNull();
    expect(round.getByRole("button", { name: "Red Rising" })).toBeTruthy();
  });
});
