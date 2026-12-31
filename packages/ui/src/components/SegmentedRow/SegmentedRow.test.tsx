import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { SegmentedRow } from "@ValenceUI/SegmentedRow";

const ITEMS = [
  { id: "books", label: "Books" },
  { id: "shows", label: "Shows" },
  { id: "storage", label: "Storage" },
] as const;

describe("SegmentedRow", () => {
  it("lets nothing be pressed while it is held", async () => {
    const onSelect = vi.fn();

    render(
      <SegmentedRow
        label="Which library"
        items={ITEMS}
        value="books"
        onSelect={onSelect}
        isDisabled
      />,
    );

    await userEvent.click(screen.getByRole("button", { name: "Shows" }));

    expect(screen.getByRole("button", { name: "Shows" })).toBeDisabled();
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("says which one is chosen rather than only drawing it", () => {
    render(<SegmentedRow label="Which library" items={ITEMS} value="shows" onSelect={() => {}} />);

    expect(screen.getByRole("button", { name: "Shows" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Books" })).not.toHaveAttribute("aria-pressed");
  });

  it("tells the caller which one was pressed", async () => {
    const chose = vi.fn();

    render(<SegmentedRow label="Which library" items={ITEMS} value="books" onSelect={chose} />);

    await userEvent.click(screen.getByRole("button", { name: "Storage" }));

    expect(chose).toHaveBeenCalledWith("storage");
  });
});
