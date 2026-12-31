import { render, userEvent } from "@testing-library/react-native";
import { ArrangementRow } from "@ValenceTv/screens/Catalogue/components/ArrangementRow/ArrangementRow";

describe("ArrangementRow", () => {
  it("is told the order pressed, keeping what is left out as it was", async () => {
    const onArrange = jest.fn();
    const drawn = await render(
      <ArrangementRow
        arrangement={{ order: "added", isHidingWatched: true }}
        onArrange={onArrange}
        onFocus={jest.fn()}
        isFiltered={false}
        onFilters={jest.fn()}
      />,
    );

    await userEvent.press(drawn.getByRole("button", { name: "Rating" }));

    expect(onArrange).toHaveBeenCalledWith({ order: "rating", isHidingWatched: true });
  });

  it("turns leaving out what has been watched on and off", async () => {
    const onArrange = jest.fn();
    const drawn = await render(
      <ArrangementRow
        arrangement={{ order: "size", isHidingWatched: true }}
        onArrange={onArrange}
        onFocus={jest.fn()}
        isFiltered={false}
        onFilters={jest.fn()}
      />,
    );

    await userEvent.press(drawn.getByRole("button", { name: "Unwatched only" }));

    expect(onArrange).toHaveBeenCalledWith({ order: "size", isHidingWatched: false });
  });

  it("opens the filters, lit while any is set", async () => {
    const onFilters = jest.fn();
    const drawn = await render(
      <ArrangementRow
        arrangement={{ order: "added", isHidingWatched: false }}
        onArrange={jest.fn()}
        onFocus={jest.fn()}
        isFiltered
        onFilters={onFilters}
      />,
    );

    await userEvent.press(drawn.getByRole("button", { name: "Filters" }));

    expect(onFilters).toHaveBeenCalled();
  });
});
