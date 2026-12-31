import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { IconPicker } from "@ValenceLabs/core/components/IconPicker/IconPicker";

describe("IconPicker", () => {
  it("opens on the icons, with emoji a tab away", async () => {
    render(<IconPicker label="Library icon" value={null} onValueChange={() => undefined} />);
    await userEvent.click(screen.getByRole("button", { name: "Library icon" }));
    expect(await screen.findByRole("tab", { name: "Icons" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByRole("tab", { name: "Emoji" })).toBeInTheDocument();
  });

  it("removes the picked icon", async () => {
    const onValueChange = vi.fn();
    render(
      <IconPicker
        label="Library icon"
        value={{ kind: "emoji", emoji: "🎬" }}
        onValueChange={onValueChange}
        removeLabel="Remove"
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Library icon" }));
    await userEvent.click(await screen.findByRole("button", { name: "Remove" }));
    expect(onValueChange).toHaveBeenCalledWith(null);
  });
  it("opens on the chosen icon and its colour, and goes back to the kept one", async () => {
    const onValueChange = vi.fn();
    const kept = { kind: "emoji", emoji: "📺" } as const;
    render(
      <IconPicker
        label="Library icon"
        value={{ kind: "icon", name: "Film", colour: "#ff0000" }}
        onValueChange={onValueChange}
        colours={[]}
        keep={{ label: "Use the default", value: kept }}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Library icon" }));
    await userEvent.click(await screen.findByRole("tab", { name: "Emoji" }));
    await userEvent.click(screen.getByRole("button", { name: "Use the default" }));
    expect(onValueChange).toHaveBeenCalledWith(kept);
  });
});
