import { useState } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { RichTextField } from "@ValenceUI/RichTextField";

const Harness = ({ start = "", limit = 500 }: { start?: string; limit?: number }) => {
  const [value, setValue] = useState(start);

  return (
    <>
      <RichTextField
        label="Message"
        value={value}
        onValueChange={setValue}
        limit={limit}
        placeholder="Server restarting at 10pm"
        description="Shown at the top of every page."
      />
      <output aria-label="Written">{value}</output>
      <button
        type="button"
        onClick={() => {
          setValue("");
        }}
      >
        Clear
      </button>
    </>
  );
};

const selectAll = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(screen.getByRole("textbox", { name: "Message" }));
  await user.keyboard("{Control>}a{/Control}");
};

describe("RichTextField", () => {
  it("names the editor by its label and describes it by the line beneath", () => {
    render(<Harness />);

    const box = screen.getByRole("textbox", { name: "Message" });

    expect(box).toHaveAccessibleDescription("Shown at the top of every page.");
    expect(box).toHaveAttribute("aria-multiline", "true");
    expect(box).toHaveAttribute("aria-placeholder", "Server restarting at 10pm");
  });

  it("shows the placeholder only while it is empty", () => {
    const { unmount } = render(<Harness />);

    expect(screen.getByText("Server restarting at 10pm")).toBeInTheDocument();
    unmount();

    render(<Harness start="Hello" />);

    expect(screen.queryByText("Server restarting at 10pm")).not.toBeInTheDocument();
  });

  it("takes the placeholder away once a list or quote is started, though nothing is written yet", async () => {
    const user = userEvent.setup({ delay: null });
    render(<Harness />);

    await user.click(screen.getByRole("textbox", { name: "Message" }));
    await user.click(screen.getByRole("button", { name: "Bulleted list" }));

    expect(screen.queryByText("Server restarting at 10pm")).not.toBeInTheDocument();
  });

  it("shows a message it is given with its formatting", () => {
    render(<Harness start="**Restarting** at ||10pm||" />);

    expect(screen.getByText("Restarting").tagName).toBe("STRONG");
    expect(screen.getByText("10pm")).toHaveAttribute("data-spoiler");
  });

  it("styles the chosen words from the toolbar, and writes them in marks", async () => {
    const user = userEvent.setup({ delay: null });
    render(<Harness start="Restarting" />);

    await selectAll(user);
    await user.click(screen.getByRole("button", { name: "Bold" }));

    expect(screen.getByRole("status", { name: "Written" })).toHaveTextContent("**Restarting**");
  });

  it("lights the buttons for the formatting where the cursor sits", async () => {
    const user = userEvent.setup({ delay: null });
    render(<Harness start="**Restarting**" />);

    await selectAll(user);

    expect(screen.getByRole("button", { name: "Bold" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Italic" })).not.toHaveAttribute("aria-pressed");
  });

  it("makes quotes and bulleted lists from the toolbar", async () => {
    const user = userEvent.setup({ delay: null });
    render(<Harness start="Films" />);

    await selectAll(user);
    await user.click(screen.getByRole("button", { name: "Bulleted list" }));

    expect(screen.getByRole("status", { name: "Written" })).toHaveTextContent("- Films");

    await user.click(screen.getByRole("button", { name: "Bulleted list" }));
    await user.click(screen.getByRole("button", { name: "Quote" }));

    expect(screen.getByRole("status", { name: "Written" })).toHaveTextContent("> Films");
  });

  it("takes back and puts back a change, each only when there is one", async () => {
    const user = userEvent.setup({ delay: null });
    render(<Harness start="Films" />);

    expect(screen.getByRole("button", { name: "Undo" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Redo" })).toBeDisabled();

    await selectAll(user);
    await user.click(screen.getByRole("button", { name: "Bold" }));
    await user.click(screen.getByRole("button", { name: "Undo" }));

    expect(screen.getByRole("status", { name: "Written" }).textContent).toBe("Films");

    await user.click(screen.getByRole("button", { name: "Redo" }));

    expect(screen.getByRole("status", { name: "Written" })).toHaveTextContent("**Films**");
  });

  it("keeps the box at least as tall as its grip leaves it, still growing past it", () => {
    render(<Harness />);

    const grip = screen.getByRole("separator", { name: "Height" });

    fireEvent.pointerDown(grip, { pointerId: 1, clientY: 0 });
    fireEvent.pointerMove(grip, { pointerId: 1, clientY: 300 });

    expect(grip.parentElement).toHaveStyle({ minHeight: "300px" });
  });

  it("counts the message as it will be sent", () => {
    render(<Harness start="**hi**" limit={20} />);

    expect(screen.getByText("6 of 20")).toBeInTheDocument();
  });

  it("follows a message its owner replaces, such as clearing it once posted", async () => {
    const user = userEvent.setup({ delay: null });
    render(<Harness start="Posted" />);

    await user.click(screen.getByRole("button", { name: "Clear" }));

    expect(screen.getByRole("textbox", { name: "Message" })).toHaveTextContent("");
    expect(screen.getByText("Server restarting at 10pm")).toBeInTheDocument();
  });

  it("shuts the editor and its toolbar while disabled", () => {
    render(<RichTextField label="Message" value="" onValueChange={vi.fn()} limit={500} disabled />);

    expect(screen.getByRole("textbox", { name: "Message" })).toHaveAttribute(
      "contenteditable",
      "false",
    );
    expect(screen.getByRole("button", { name: "Bold" })).toBeDisabled();
  });

  it("tells its owner nothing until the message changes", async () => {
    const onValueChange = vi.fn();
    render(
      <RichTextField label="Message" value="**a**" onValueChange={onValueChange} limit={500} />,
    );

    await act(async () => {
      await Promise.resolve();
    });

    expect(onValueChange).not.toHaveBeenCalled();
  });
});
