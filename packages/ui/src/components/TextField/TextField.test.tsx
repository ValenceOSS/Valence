import { createRef } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { TextField } from "@ValenceUI/TextField";

describe("TextField", () => {
  it("reports each typed character", async () => {
    const onValueChange = vi.fn();
    const user = userEvent.setup({ delay: null });
    render(<TextField label="Email" value="" onValueChange={onValueChange} />);

    await user.type(screen.getByLabelText("Email"), "a");

    expect(onValueChange).toHaveBeenCalledWith("a");
  });

  it("marks itself invalid and announces the error", () => {
    render(
      <TextField label="Email" value="nope" onValueChange={vi.fn()} error="Enter a valid email" />,
    );

    expect(screen.getByLabelText("Email")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("alert")).toHaveTextContent("Enter a valid email");
  });

  it("is described by its description and its error together when it has both", () => {
    render(
      <TextField
        label="Email"
        value="nope"
        onValueChange={vi.fn()}
        description="Where we write to you"
        error="Enter a valid email"
      />,
    );

    expect(screen.getByLabelText("Email")).toHaveAccessibleDescription(
      "Where we write to you Enter a valid email",
    );
  });

  it("says nothing about validity when there is no error", () => {
    render(<TextField label="Email" value="" onValueChange={vi.fn()} />);

    expect(screen.getByLabelText("Email")).not.toHaveAttribute("aria-invalid");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("masks a password field", () => {
    render(<TextField label="Password" value="" onValueChange={vi.fn()} type="password" />);

    expect(screen.getByLabelText("Password")).toHaveAttribute("type", "password");
  });

  it("does not accept input when disabled", async () => {
    const onValueChange = vi.fn();
    const user = userEvent.setup({ delay: null });
    render(<TextField label="Email" value="" onValueChange={onValueChange} disabled />);

    await user.type(screen.getByLabelText("Email"), "a");

    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("writes at least 16px on a touch screen, so the phone does not zoom in on it", () => {
    render(<TextField label="Name" value="" onValueChange={vi.fn()} />);

    expect(screen.getByRole("textbox", { name: "Name" })).toHaveClass(
      "coarse:text-[length:max(1rem,1em)]",
    );
  });

  describe("wearing no box", () => {
    it("keeps the label for a reader even when the page does not show it", () => {
      render(<TextField label="Search" value="" onValueChange={vi.fn()} isBare isLabelHidden />);

      expect(screen.getByLabelText("Search")).toBeInTheDocument();
      expect(screen.getByText("Search")).toHaveClass("sr-only");
    });
  });

  it("takes focus on mount for a field that is the whole point of the page", () => {
    render(<TextField label="Search" value="" onValueChange={vi.fn()} hasFocusOnMount />);

    expect(screen.getByLabelText("Search")).toHaveFocus();
  });
});

describe("the sizes a field comes in", () => {
  it("puts the description under the field when told to, still linked to the input", () => {
    render(
      <TextField
        label="Username"
        value=""
        onValueChange={vi.fn()}
        description="Letters and numbers"
        descriptionPlacement="below"
      />,
    );

    const input = screen.getByLabelText("Username");
    const note = screen.getByText("Letters and numbers");

    expect(input).toHaveAccessibleDescription("Letters and numbers");
    expect(input.compareDocumentPosition(note) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("puts the error in the description's place under the field, and describes the input by it", () => {
    render(
      <TextField
        label="Username"
        value="a"
        onValueChange={vi.fn()}
        description="Letters and numbers"
        descriptionPlacement="below"
        error="That one is taken"
      />,
    );

    const input = screen.getByLabelText("Username");

    expect(screen.getByRole("alert")).toHaveTextContent("That one is taken");
    expect(screen.queryByText("Letters and numbers")).toBeNull();
    expect(input).toHaveAccessibleDescription("That one is taken");
    expect(input).toHaveAttribute("aria-invalid", "true");
  });

  it("describes the input by an error under it even with no description", () => {
    render(
      <TextField
        label="Username"
        value="a"
        onValueChange={vi.fn()}
        descriptionPlacement="below"
        error="That one is taken"
      />,
    );

    expect(screen.getByLabelText("Username")).toHaveAccessibleDescription("That one is taken");
  });

  it("describes the input by nothing when below with neither description nor error", () => {
    render(
      <TextField label="Username" value="" onValueChange={vi.fn()} descriptionPlacement="below" />,
    );

    expect(screen.getByLabelText("Username")).not.toHaveAttribute("aria-describedby");
  });
});

describe("a control after the field", () => {
  it("becomes a box for several lines where it is given rows, reaching the caller by its own ref", async () => {
    const user = userEvent.setup({ delay: null });
    const onValueChange = vi.fn();
    const areaRef = createRef<HTMLTextAreaElement>();

    render(
      <TextField
        label="Template"
        value=""
        rows={6}
        isCode
        areaRef={areaRef}
        onValueChange={onValueChange}
      />,
    );

    const box = screen.getByRole("textbox", { name: "Template" });

    expect(box.tagName.toLowerCase()).toBe("textarea");
    expect(box).toHaveAttribute("rows", "6");
    expect(box).toHaveAttribute("spellcheck", "false");
    expect(areaRef.current).toBe(box);

    await user.type(box, "a");

    expect(onValueChange).toHaveBeenCalledWith("a");
  });

  it("shows what its value is counted in inside the box and reads it out with the field", () => {
    render(
      <TextField
        label="Rating"
        type="number"
        unit="/ 10"
        value="7"
        onValueChange={() => undefined}
      />,
    );

    const field = screen.getByLabelText("Rating");

    expect(field).toHaveAccessibleDescription("/ 10");
    expect(field).toHaveClass("pe-12");
  });
});
