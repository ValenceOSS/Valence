import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ToolbarChoice } from "@ValenceScreens/components/ToolbarChoice/ToolbarChoice";

const OPTIONS = [
  { id: "all", label: "Every library" },
  { id: "a", label: "Films", group: "Here" },
  { id: "b", label: "Old films", group: "Den" },
];

describe("ToolbarChoice", () => {
  it("says the option chosen from its menu, grouped by where each is from", async () => {
    const actor = userEvent.setup();
    const onValueChange = vi.fn();

    render(
      <ToolbarChoice
        label="Which library"
        options={OPTIONS}
        value="all"
        onValueChange={onValueChange}
      />,
    );
    await actor.click(screen.getByRole("button", { name: "Which library" }));

    expect(await screen.findByRole("group", { name: "Den" })).toBeInTheDocument();

    await actor.click(screen.getByRole("menuitem", { name: "Old films" }));

    expect(onValueChange).toHaveBeenCalledWith("b");
  });
});
