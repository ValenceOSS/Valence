import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { NumberField } from "@ValenceLabs/core/components/NumberField/NumberField";

describe("NumberField", () => {
  it("steps its number up and down within its bounds", async () => {
    const onValueChange = vi.fn();
    render(
      <NumberField
        label="Streams"
        min={1}
        max={3}
        defaultValue={2}
        lessLabel="Fewer"
        moreLabel="More"
        onValueChange={onValueChange}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "More" }));
    expect(onValueChange).toHaveBeenLastCalledWith(3);
    expect(screen.getByRole("button", { name: "More" })).toBeDisabled();
  });

  it("offers ready values", async () => {
    const onValueChange = vi.fn();
    render(
      <NumberField
        label="Streams"
        min={1}
        max={10}
        defaultValue={2}
        presets={[{ label: "Five", value: 5 }]}
        onValueChange={onValueChange}
      />,
    );
    expect(screen.getByRole("group", { name: "Ready values for streams" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Five" }));
    expect(onValueChange).toHaveBeenLastCalledWith(5);
  });
  it("shows its number in the words it is given, round a ring, and hides the roll while typed", () => {
    const { rerender } = render(
      <NumberField
        label="Bitrate"
        min={0}
        max={2000}
        step={1}
        value={800}
        ring
        size="lg"
        format={(n) => `${n} kb/s`}
      />,
    );
    const field = screen.getByRole("textbox", { name: "Bitrate" });
    expect(field).toHaveAttribute("aria-valuetext", "800 kb/s");
    fireEvent.keyDown(field, { key: "5" });
    expect(field).toHaveAttribute("data-typing");
    fireEvent.keyDown(field, { key: "Enter" });
    expect(field).not.toHaveAttribute("data-typing");
    fireEvent.keyDown(field, { key: "7" });
    fireEvent.blur(field);
    expect(field).not.toHaveAttribute("data-typing");
    fireEvent.keyDown(field, { key: "a" });
    rerender(<NumberField key="even" label="Bitrate" min={5} max={5} />);
    expect(screen.getByRole("textbox", { name: "Bitrate" })).toHaveValue("5");
  });

  it("ignores an emptied field", () => {
    const onValueChange = vi.fn();
    render(
      <NumberField
        label="Streams"
        min={1}
        max={10}
        defaultValue={4}
        onValueChange={onValueChange}
      />,
    );
    const field = screen.getByRole("textbox", { name: "Streams" });
    fireEvent.change(field, { target: { value: "" } });
    fireEvent.blur(field);
    expect(onValueChange).not.toHaveBeenCalledWith(null);
  });
});
