import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { FilterSplit } from "@ValenceLabs/core/components/FilterSplit/FilterSplit";

const GROUPS = [
  {
    name: "Decade",
    options: [
      { id: "decade:1990", label: "1990s" },
      { id: "decade:2000", label: "2000s" },
    ],
  },
  { name: "Rating", options: [{ id: "rating:8", label: "8 and up" }], isSingle: true },
];

describe("FilterSplit", () => {
  it("opens a menu for each group, side by side in one named track", async () => {
    const onChange = vi.fn();
    render(
      <FilterSplit label="Filter films" groups={GROUPS} selected={new Set()} onChange={onChange} />,
    );
    expect(screen.getByRole("group", { name: "Filter films" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Decade" }));
    await userEvent.click(await screen.findByRole("menuitemcheckbox", { name: "1990s" }));
    expect(onChange).toHaveBeenCalledWith(new Set(["decade:1990"]));
  });

  it("shows what is being looked through first, and changes it from its menu", async () => {
    const onScope = vi.fn();
    render(
      <FilterSplit
        label="Filter the library"
        groups={[]}
        selected={new Set()}
        onChange={vi.fn()}
        scope={{
          label: "What to look for",
          options: [
            { id: "everything", label: "Everything" },
            { id: "films", label: "Films" },
          ],
          value: "everything",
          onChange: onScope,
        }}
      />,
    );
    expect(screen.getByRole("button", { name: "What to look for" })).toHaveTextContent(
      "Everything",
    );
    await userEvent.click(screen.getByRole("button", { name: "What to look for" }));
    await userEvent.click(await screen.findByRole("menuitemradio", { name: "Films" }));
    expect(onScope).toHaveBeenCalledWith("films");
  });

  it("takes one choice only in a group that allows one", async () => {
    const onChange = vi.fn();
    render(
      <FilterSplit label="Filter films" groups={GROUPS} selected={new Set()} onChange={onChange} />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Rating" }));
    await userEvent.click(await screen.findByRole("menuitemradio", { name: "8 and up" }));
    expect(onChange).toHaveBeenCalledWith(new Set(["rating:8"]));
  });
});
