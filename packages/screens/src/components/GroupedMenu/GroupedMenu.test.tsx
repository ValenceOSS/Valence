import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Plus as PlusIcon } from "@keyline-icons/react";
import { describe, expect, it, vi } from "vitest";
import { GroupedMenu } from "@ValenceScreens/components/GroupedMenu/GroupedMenu";

describe("GroupedMenu", () => {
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

  it("cannot be opened with nothing in it", () => {
    render(<GroupedMenu label="Empty" icon={PlusIcon} groups={[{ items: [] }]} />);

    expect(screen.getByRole("button", { name: "Empty" })).toBeDisabled();
  });
});
