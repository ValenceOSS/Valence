import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { TickRail } from "@ValenceLabs/core/components/TickRail/TickRail";

const sections = [
  { id: "general", title: "General" },
  { id: "playback", title: "Playback" },
];

const many = Array.from({ length: 8 }, (_, n) => ({
  id: `s${n}`,
  title: `Section ${n}`,
  detail: n % 2 === 0 ? `${n} items` : undefined,
}));

describe("TickRail", () => {
  it("marks the section in view and jumps to another", async () => {
    const onSelect = vi.fn();
    render(
      <TickRail label="On this page" sections={sections} current="general" onSelect={onSelect} />,
    );
    expect(screen.getByRole("navigation", { name: "On this page" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "General" })).toHaveAttribute(
      "aria-current",
      "location",
    );
    await userEvent.click(screen.getByRole("button", { name: "Playback" }));
    expect(onSelect).toHaveBeenCalledWith("playback");
  });
  it("swells around the pointer and previews the section under it", () => {
    render(<TickRail label="Months" sections={many} current="s9" onSelect={vi.fn()} />);
    const rail = screen.getByRole("button", { name: "Section 0" }).parentElement!;
    vi.spyOn(rail, "getBoundingClientRect").mockReturnValue(
      DOMRect.fromRect({ x: 0, y: 0, width: 24, height: 192 }),
    );
    fireEvent.pointerMove(rail, { clientY: 60 });
    expect(rail).toHaveAttribute("data-pointing");
    expect(screen.getByText("2 items")).toBeInTheDocument();
    fireEvent.pointerMove(rail, { clientY: 500 });
    expect(screen.getAllByText("Section 7").length).toBeGreaterThan(0);
    fireEvent.pointerLeave(rail);
    expect(rail).not.toHaveAttribute("data-pointing");
    expect(screen.getByRole("button", { name: "Section 0" })).toHaveAttribute("tabindex", "0");
  });

  it("walks its ticks with the arrow keys, Home and End", () => {
    render(<TickRail label="Months" sections={many} current="s3" onSelect={vi.fn()} />);
    const start = screen.getByRole("button", { name: "Section 3" });
    const rail = start.parentElement!;
    fireEvent.keyDown(rail, { key: "ArrowDown" });
    expect(screen.getByRole("button", { name: "Section 4" })).toHaveFocus();
    fireEvent.keyDown(rail, { key: "ArrowUp" });
    expect(start).toHaveFocus();
    fireEvent.keyDown(rail, { key: "End" });
    expect(screen.getByRole("button", { name: "Section 7" })).toHaveFocus();
    fireEvent.keyDown(rail, { key: "ArrowDown" });
    expect(screen.getByRole("button", { name: "Section 7" })).toHaveFocus();
    fireEvent.keyDown(rail, { key: "Home" });
    expect(screen.getByRole("button", { name: "Section 0" })).toHaveFocus();
    fireEvent.keyDown(rail, { key: "Tab" });
    fireEvent.blur(screen.getByRole("button", { name: "Section 0" }));
  });
});
