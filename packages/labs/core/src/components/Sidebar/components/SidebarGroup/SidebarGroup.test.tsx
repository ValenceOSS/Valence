import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Film, Tv } from "@keyline-icons/react";
import { describe, expect, it, vi } from "vitest";
import { createRef } from "react";
import { SidebarGroup } from "@ValenceLabs/core/components/Sidebar/components/SidebarGroup/SidebarGroup";

const groups = [
  {
    id: "library",
    label: "Library",
    foldable: true,
    items: [
      { value: "films", label: "Films", icon: Film },
      { value: "shows", label: "Shows", icon: Tv, count: 3 },
    ],
  },
];

describe("SidebarGroup", () => {
  it("folds its places away", async () => {
    const [group] = groups;
    if (group === undefined) return;
    render(
      <SidebarGroup
        {...group}
        value="films"
        lit="films"
        rail={false}
        cards={false}
        washRef={createRef()}
        tickRef={createRef()}
        onNavigate={vi.fn()}
        onPoint={vi.fn()}
      />,
    );
    const fold = screen.getByRole("button", { name: /Library/u });
    expect(fold).toHaveAttribute("aria-expanded", "true");
    await userEvent.click(fold);
    expect(fold).toHaveAttribute("aria-expanded", "false");
  });

  it("says when it is folded or opened", async () => {
    const [group] = groups;
    if (group === undefined) return;
    const onOpenChange = vi.fn();
    render(
      <SidebarGroup
        {...group}
        onOpenChange={onOpenChange}
        value="films"
        lit="films"
        rail={false}
        cards={false}
        washRef={createRef()}
        tickRef={createRef()}
        onNavigate={vi.fn()}
        onPoint={vi.fn()}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: /Library/u }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
