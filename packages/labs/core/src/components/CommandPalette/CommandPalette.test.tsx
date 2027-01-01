import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { CommandPalette } from "@ValenceLabs/core/components/CommandPalette/CommandPalette";

const groups = [
  {
    heading: "Go to",
    items: [
      { id: "films", label: "Films" },
      { id: "settings", label: "Settings" },
    ],
  },
];

describe("CommandPalette", () => {
  it("finds a command by name and runs it", async () => {
    const onSelect = vi.fn();
    render(
      <CommandPalette
        label="Commands"
        open
        onOpenChange={() => undefined}
        groups={groups}
        onSelect={onSelect}
      />,
    );
    await userEvent.type(screen.getByRole("combobox"), "sett");
    expect(screen.queryByRole("option", { name: "Films" })).not.toBeInTheDocument();
    await userEvent.keyboard("{Enter}");
    expect(onSelect).toHaveBeenCalledWith("settings");
  });

  it("says when nothing matches", async () => {
    render(
      <CommandPalette
        label="Commands"
        open
        onOpenChange={() => undefined}
        groups={groups}
        onSelect={() => undefined}
        emptyLabel="Nothing found"
      />,
    );
    await userEvent.type(screen.getByRole("combobox"), "zzz");
    expect(screen.getByText(/Nothing found/u)).toBeInTheDocument();
  });

  it("leaves the search to its owner when given a query", async () => {
    const onQueryChange = vi.fn();
    render(
      <CommandPalette
        label="Commands"
        open
        onOpenChange={() => undefined}
        groups={groups}
        onSelect={() => undefined}
        query="zzz"
        onQueryChange={onQueryChange}
      />,
    );
    expect(screen.getByRole("option", { name: "Films" })).toBeInTheDocument();
    await userEvent.type(screen.getByRole("combobox"), "a");
    expect(onQueryChange).toHaveBeenCalled();
  });

  it("closes from its button, for a screen with no keyboard", async () => {
    const onOpenChange = vi.fn();
    render(
      <CommandPalette
        label="Commands"
        open
        onOpenChange={onOpenChange}
        groups={groups}
        onSelect={() => undefined}
        closeLabel="Shut"
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Shut" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
