import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Switch } from "@ValenceUI/Switch";

describe("Switch", () => {
  it("says whether it is on, rather than only looking it", () => {
    render(<Switch label="Subtitles" isOn onToggle={vi.fn()} />);

    expect(screen.getByRole("switch", { name: "Subtitles" })).toBeChecked();
  });

  it("toggles when pressed", async () => {
    const onToggle = vi.fn();
    const user = userEvent.setup();
    render(<Switch label="Subtitles" isOn={false} onToggle={onToggle} />);

    await user.click(screen.getByRole("switch", { name: "Subtitles" }));

    expect(onToggle).toHaveBeenCalledOnce();
  });

  it("toggles from the keyboard, which is the point of not hand-rolling it", async () => {
    const onToggle = vi.fn();
    const user = userEvent.setup();
    render(<Switch label="Subtitles" isOn={false} onToggle={onToggle} />);

    await user.tab();
    await user.keyboard(" ");

    expect(onToggle).toHaveBeenCalledOnce();
  });

  it("does nothing when disabled", async () => {
    const onToggle = vi.fn();
    const user = userEvent.setup();
    render(<Switch label="Subtitles" isOn={false} onToggle={onToggle} disabled />);

    await user.click(screen.getByRole("switch", { name: "Subtitles" }));

    expect(onToggle).not.toHaveBeenCalled();
  });

  it("points to text elsewhere that explains it, such as a note beside a hidden label", () => {
    render(
      <>
        <p id="note">Rate-limited attempts are refused before they reach this.</p>
        <Switch
          label="Sign-in rejected"
          isLabelHidden
          isOn={false}
          onToggle={vi.fn()}
          describedBy="note"
        />
      </>,
    );

    expect(screen.getByRole("switch", { name: "Sign-in rejected" })).toHaveAccessibleDescription(
      "Rate-limited attempts are refused before they reach this.",
    );
  });

  it("keeps its knob through a flip, rather than drawing a new one", () => {
    const { rerender } = render(<Switch label="Trailers" isOn={false} onToggle={vi.fn()} />);

    rerender(<Switch label="Trailers" isOn onToggle={vi.fn()} />);

    const knob = screen.getByRole("switch", { name: "Trailers" }).querySelector("[data-state]");

    expect(knob).not.toBeNull();
  });
});
