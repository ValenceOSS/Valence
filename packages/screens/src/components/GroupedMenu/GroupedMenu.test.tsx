import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Plus as PlusIcon } from "@keyline-icons/react";
import { describe, expect, it, vi } from "vitest";
import { GroupedMenu } from "./GroupedMenu";

describe("GroupedMenu", () => {
  it("opens its choices in their groups and does the one chosen", async () => {
    const onPlay = vi.fn();
    const onForget = vi.fn();

    render(
      <GroupedMenu
        label="More for Discovery"
        icon={PlusIcon}
        groups={[
          { name: "Play", items: [{ id: "play", label: "Play next", onChoose: onPlay }] },
          {
            name: "Library",
            items: [
              { id: "forget", label: "Forget it", isDestructive: true, onChoose: onForget },
              { id: "held", label: "Held back", isDisabled: true, onChoose: vi.fn() },
            ],
          },
          { name: "Nothing", items: [] },
        ]}
      />,
    );

    await userEvent.click(screen.getByRole("button", { name: "More for Discovery" }));

    expect(await screen.findByRole("group", { name: "Play" })).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Nothing" })).not.toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "Forget it" })).toHaveAttribute(
      "data-tone",
      "error",
    );
    expect(screen.getByRole("menuitem", { name: "Held back" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );

    await userEvent.click(await screen.findByRole("menuitem", { name: "Play next" }));

    expect(onPlay).toHaveBeenCalledOnce();
    expect(onForget).not.toHaveBeenCalled();
  });

  it("says more under a choice, and names a worded button by its label", async () => {
    render(
      <GroupedMenu
        label="Make something new"
        groups={[
          {
            items: [{ id: "liked", label: "Liked songs", detail: "Every song", onChoose: vi.fn() }],
          },
        ]}
      >
        New
      </GroupedMenu>,
    );

    await userEvent.click(screen.getByRole("button", { name: "Make something new" }));

    expect(await screen.findByText("Every song")).toBeInTheDocument();
    expect(screen.queryByRole("group")).not.toBeInTheDocument();
  });

  it("shows three dots, named by its label, when given no picture or words", () => {
    render(
      <GroupedMenu
        label="More for Sort title"
        groups={[{ items: [{ id: "one", label: "One", onChoose: () => undefined }] }]}
      />,
    );

    expect(screen.getByRole("button", { name: "More for Sort title" })).toBeInTheDocument();
  });

  it("cannot be opened with nothing in it", () => {
    render(<GroupedMenu label="Empty" icon={PlusIcon} groups={[{ items: [] }]} />);

    expect(screen.getByRole("button", { name: "Empty" })).toBeDisabled();
  });

  it("sets a display name so devtools can identify it", () => {
    expect(GroupedMenu.displayName).toBe("GroupedMenu");
  });
});
