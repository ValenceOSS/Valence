import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ToolbarChoice } from "./ToolbarChoice";

const OPTIONS = [
  { id: "all", label: "Every library" },
  { id: "a", label: "Films", group: "Here" },
  { id: "b", label: "Old films", group: "Den" },
];

describe("ToolbarChoice", () => {
  it("shows the choice in force with its count", () => {
    render(
      <ToolbarChoice
        label="Which library"
        options={OPTIONS}
        value="a"
        count={12}
        onValueChange={vi.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: "Which library" })).toHaveTextContent("Films12");
  });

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

  it("sets a display name so devtools can identify it", () => {
    expect(ToolbarChoice.displayName).toBe("ToolbarChoice");
  });
});
