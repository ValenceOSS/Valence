import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { SeasonPicker } from "@ValenceScreens/components/ShowDialog/components/SeasonPicker/SeasonPicker";

const seasonsUpTo = (last: number) =>
  Array.from({ length: last }, (_, at) => ({ seasonNumber: at + 1, isHeld: true }));

describe("SeasonPicker", () => {
  it("lists the seasons in a menu, however few there are, and tells the one chosen", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();

    render(<SeasonPicker seasons={seasonsUpTo(4)} value={1} onChange={onChange} />);

    await user.click(screen.getByRole("button", { name: "Season" }));
    await user.click(await screen.findByRole("menuitemradio", { name: /Season 3/ }));

    expect(onChange).toHaveBeenCalledWith(3);
  });

  it("says a season the library does not hold is not held", async () => {
    const user = userEvent.setup();

    render(
      <SeasonPicker
        seasons={[...seasonsUpTo(9), { seasonNumber: 10, isHeld: false }]}
        value={1}
        onChange={vi.fn()}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Season" }));

    expect(await screen.findByRole("menuitemradio", { name: /Season 10/ })).toHaveTextContent(
      "Not in any library",
    );
  });

  it("names the specials by their own name, and chooses them as null", async () => {
    const onChange = vi.fn();

    render(
      <SeasonPicker
        seasons={[{ seasonNumber: null, isHeld: true }, ...seasonsUpTo(2)]}
        value={1}
        onChange={onChange}
      />,
    );

    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: "Season" }));
    await user.click(await screen.findByRole("menuitemradio", { name: /Other/ }));

    expect(onChange).toHaveBeenCalledWith(null);
  });
});
