import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Checkbox } from "@ValenceUI/Checkbox";

describe("Checkbox", () => {
  it("ticks when its words are pressed, not only its box, and once", async () => {
    const onCheckedChange = vi.fn();
    const user = userEvent.setup();
    render(<Checkbox label="Burn in subtitles" onCheckedChange={onCheckedChange} />);

    await user.click(screen.getByText("Burn in subtitles"));

    expect(onCheckedChange).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("checkbox", { name: "Burn in subtitles" })).toBeChecked();
  });

  it("ignores its words being pressed when disabled", async () => {
    const onCheckedChange = vi.fn();
    const user = userEvent.setup();
    render(<Checkbox label="Burn in subtitles" disabled onCheckedChange={onCheckedChange} />);

    await user.click(screen.getByText("Burn in subtitles"));

    expect(onCheckedChange).not.toHaveBeenCalled();
  });

  it("does not report a change when disabled", async () => {
    const onCheckedChange = vi.fn();
    const user = userEvent.setup();
    render(<Checkbox label="Burn in subtitles" disabled onCheckedChange={onCheckedChange} />);

    await user.click(screen.getByRole("checkbox", { name: "Burn in subtitles" }));

    expect(onCheckedChange).not.toHaveBeenCalled();
  });
});

describe("Checkbox, with a qualification beneath it", () => {
  it("describes nothing where nothing was said", () => {
    render(<Checkbox label="Plain" />);

    expect(screen.getByRole("checkbox")).not.toHaveAccessibleDescription();
  });
});

describe("Checkbox standing for several things at once", () => {
  it("says it is partly ticked rather than ticked or not", () => {
    render(<Checkbox label="Everything over 20 GB" isMixed />);

    expect(screen.getByRole("checkbox", { name: "Everything over 20 GB" })).toHaveAttribute(
      "aria-checked",
      "mixed",
    );
  });

  it("hides its label but keeps its description on show when it has one", () => {
    render(<Checkbox label="Select Dune" description="Requested by Sam" isLabelHidden />);

    expect(
      screen.getByRole("checkbox", { name: "Select Dune", description: "Requested by Sam" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Select Dune")).toHaveClass("sr-only");
    expect(screen.getByText("Requested by Sam")).not.toHaveClass("sr-only");
  });
});
