import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { SwitchList } from "@ValenceScreens/components/AdminArea/components/SwitchList/SwitchList";

const ITEMS = [
  { id: "a", name: "Admins", detail: "2 people", face: <span>A</span> },
  { id: "b", name: "Family", face: <span>F</span> },
];

describe("SwitchList", () => {
  it("says which was switched, and leaves a locked one alone", async () => {
    const onToggle = vi.fn();

    render(
      <SwitchList
        label="Roles"
        items={ITEMS}
        isOn={() => true}
        isLocked={(id) => id === "a"}
        onToggle={onToggle}
      />,
    );

    expect(screen.getByRole("switch", { name: "Admins" })).toHaveAttribute("aria-disabled", "true");

    await userEvent.click(screen.getByRole("switch", { name: "Family" }));

    expect(onToggle).toHaveBeenCalledWith("b");
  });
});
