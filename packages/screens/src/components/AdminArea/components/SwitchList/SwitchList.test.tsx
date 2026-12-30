import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { SwitchList } from "./SwitchList";

const ITEMS = [
  { id: "a", name: "Admins", detail: "2 people", face: <span>A</span> },
  { id: "b", name: "Family", face: <span>F</span> },
];

describe("SwitchList", () => {
  it("draws each thing with its line and a switch named for it", () => {
    render(<SwitchList label="Roles" items={ITEMS} isOn={(id) => id === "a"} onToggle={vi.fn()} />);

    expect(screen.getByRole("list", { name: "Roles" })).toHaveTextContent("2 people");
    expect(screen.getByRole("switch", { name: "Admins" })).toBeChecked();
    expect(screen.getByRole("switch", { name: "Family" })).not.toBeChecked();
  });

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

  it("shows what stands in place of a switch, where something does", () => {
    render(
      <SwitchList
        label="Roles"
        items={ITEMS}
        isOn={() => true}
        onToggle={vi.fn()}
        endOf={(id) => (id === "a" ? <span>Done already</span> : null)}
      />,
    );

    expect(screen.getByText("Done already")).toBeInTheDocument();
    expect(screen.queryByRole("switch", { name: "Admins" })).not.toBeInTheDocument();
    expect(screen.getByRole("switch", { name: "Family" })).toBeInTheDocument();
  });

  it("sets a display name so devtools can identify it", () => {
    expect(SwitchList.displayName).toBe("SwitchList");
  });
});
