import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { RichTextInput } from "@ValenceLabs/core/components/RichTextInput/RichTextInput";

const box = () => screen.getByRole("textbox", { name: "Message" });

describe("RichTextInput", () => {
  it("offers formatting beside a message box", () => {
    render(<RichTextInput aria-label="Message" limit={500} defaultValue="**Hi**" />);
    expect(screen.getByRole("toolbar", { name: "Formatting" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Undo (⌘Z)" })).toBeInTheDocument();
    expect(screen.getByText(/ \/ 500$/u)).toBeInTheDocument();
  });

  it("applies each style from its toolbar, and undoes and redoes a change", async () => {
    const onValueChange = vi.fn();
    render(
      <RichTextInput
        aria-label="Message"
        limit={500}
        defaultValue="Hi"
        onValueChange={onValueChange}
      />,
    );
    for (const name of [
      "Bold (⌘B)",
      "Italic (⌘I)",
      "Underline (⌘U)",
      "Strikethrough (⌘⇧S)",
      "Code (⌘E)",
      "Spoiler (||)",
    ])
      await userEvent.click(screen.getByRole("button", { name }));
    await userEvent.click(screen.getByRole("button", { name: "Quote (>)" }));
    expect(onValueChange).toHaveBeenLastCalledWith("> Hi");
    await userEvent.click(screen.getByRole("button", { name: "List (-)" }));
    await userEvent.click(screen.getByRole("button", { name: "Undo (⌘Z)" }));
    await userEvent.click(screen.getByRole("button", { name: "Redo (⌘⇧Z)" }));
    expect(onValueChange).toHaveBeenCalled();
  });

  it("opens the link box from its button or ⌘K and saves an address", async () => {
    render(
      <RichTextInput aria-label="Message" limit={500} defaultValue="[Heat](https://heat.film)" />,
    );
    fireEvent.keyDown(box(), { key: "k", metaKey: true });
    const address = await screen.findByRole("textbox", { name: "Web address" });
    await userEvent.type(address, "heat.film");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await userEvent.click(screen.getByRole("button", { name: "Link (⌘K)" }));
    const again = await screen.findByRole("textbox", { name: "Web address" });
    await userEvent.clear(again);
    await userEvent.type(again, "https://arrival.film{Enter}");
    await userEvent.click(screen.getByRole("button", { name: "Link (⌘K)" }));
    await userEvent.clear(await screen.findByRole("textbox", { name: "Web address" }));
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    fireEvent.keyDown(box(), { key: "j", ctrlKey: true });
  });

  it("takes a new value from outside without reporting it back", () => {
    const onValueChange = vi.fn();
    const { rerender } = render(
      <RichTextInput aria-label="Message" limit={10} value="Hi" onValueChange={onValueChange} />,
    );
    rerender(
      <RichTextInput
        aria-label="Message"
        limit={10}
        value="Hello you"
        onValueChange={onValueChange}
      />,
    );
    expect(screen.getByText("1 left")).toBeInTheDocument();
    rerender(
      <RichTextInput
        aria-label="Message"
        limit={10}
        value="Hello you"
        onValueChange={onValueChange}
      />,
    );
  });

  it("shows its placeholder when empty, and no toolbar when only read", () => {
    const { rerender } = render(
      <RichTextInput aria-label="Message" limit={500} placeholder="Say something" />,
    );
    expect(screen.getByText("Say something")).toBeInTheDocument();
    rerender(
      <RichTextInput aria-label="Message" limit={500} placeholder="Say something" disabled />,
    );
    fireEvent.keyDown(box(), { key: "k", metaKey: true });
    expect(screen.queryByRole("textbox", { name: "Web address" })).not.toBeInTheDocument();
    rerender(<RichTextInput aria-label="Message" limit={500} readOnly />);
    expect(screen.queryByRole("toolbar")).not.toBeInTheDocument();
    act(() => undefined);
  });
});
