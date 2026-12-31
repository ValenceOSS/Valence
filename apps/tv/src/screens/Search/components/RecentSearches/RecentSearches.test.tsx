import { render, userEvent } from "@testing-library/react-native";
import { RecentSearches } from "@ValenceTv/screens/Search/components/RecentSearches/RecentSearches";

describe("RecentSearches", () => {
  it("searches one again, forgets one and clears them all", async () => {
    const onChoose = jest.fn();
    const onForget = jest.fn();
    const onClear = jest.fn();
    const drawn = await render(
      <RecentSearches
        searches={[{ words: "dune", searchedAt: "2026-01-01T00:00:00.000Z" }]}
        onChoose={onChoose}
        onForget={onForget}
        onClear={onClear}
      />,
    );

    await userEvent.press(drawn.getByLabelText("dune"));
    await userEvent.press(drawn.getByLabelText("Remove dune from recent searches"));
    await userEvent.press(drawn.getByLabelText("Clear all"));

    expect(onChoose).toHaveBeenCalledWith("dune");
    expect(onForget).toHaveBeenCalledWith("dune");
    expect(onClear).toHaveBeenCalled();
  });
});
