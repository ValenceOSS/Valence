import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Button } from "@ValenceUI/Button";

describe("Button", () => {
  it("rings itself only for a keyboard, in the quiet focus ring", () => {
    render(<Button>Play</Button>);

    expect(screen.getByRole("button", { name: "Play" })).toHaveClass("focus-visible:focus-ring");
  });

  it("defaults to type button so it never submits a form implicitly", () => {
    render(<Button>Play</Button>);

    expect(screen.getByRole("button", { name: "Play" })).toHaveAttribute("type", "button");
  });

  it("calls onClick when pressed", async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();
    render(<Button onClick={onClick}>Play</Button>);

    await user.click(screen.getByRole("button", { name: "Play" }));

    expect(onClick).toHaveBeenCalledOnce();
  });

  it("does not call onClick when disabled", async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();
    render(
      <Button disabled onClick={onClick}>
        Play
      </Button>,
    );

    await user.click(screen.getByRole("button", { name: "Play" }));

    expect(onClick).not.toHaveBeenCalled();
  });

  it("marks itself busy and disabled while loading", () => {
    render(<Button isLoading>Play</Button>);

    const button = screen.getByRole("button", { name: /Play/ });

    expect(button).toHaveAttribute("aria-busy", "true");
    expect(button).toBeDisabled();
  });

  it("shows a spinner while loading", () => {
    render(<Button isLoading>Play</Button>);

    expect(screen.getByRole("status", { name: "Working" })).toBeInTheDocument();
  });

  it("draws the main action in the confirming colour and fills the dangerous one in its own colour", () => {
    render(
      <>
        <Button variant="confirm">Save</Button>
        <Button variant="danger">Delete</Button>
      </>,
    );

    expect(screen.getByRole("button", { name: "Save" })).toHaveClass("bg-[var(--color-confirm)]");
    expect(screen.getByRole("button", { name: "Delete" })).toHaveClass("bg-danger");
  });

  describe("wearing only an icon", () => {
    it("takes its accessible name from the label, since a glyph has none", () => {
      render(
        <Button isIconOnly label="Mute">
          <span aria-hidden>x</span>
        </Button>,
      );

      expect(screen.getByRole("button", { name: "Mute" })).toBeInTheDocument();
    });
  });

  describe("naming itself", () => {
    it("shows the label to whoever rests a pointer on it", async () => {
      const user = userEvent.setup();
      render(
        <Button isIconOnly label="Mute">
          <span aria-hidden>x</span>
        </Button>,
      );

      await user.hover(screen.getByRole("button", { name: "Mute" }));

      expect(await screen.findByText("Mute")).toBeInTheDocument();
    });

    it("keeps quiet when the name is already written beside it", async () => {
      const user = userEvent.setup();
      render(
        <Button label="Mute" hasTooltip={false}>
          Mute
        </Button>,
      );

      await user.hover(screen.getByRole("button", { name: "Mute" }));

      expect(screen.getAllByText("Mute")).toHaveLength(1);
    });
  });

  describe("saying what is in force", () => {
    it("says it is pressed rather than only looking it", () => {
      render(<Button isActive>Subtitles</Button>);

      expect(screen.getByRole("button", { name: "Subtitles" })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
    });

    it("claims nothing when it is not a toggle", () => {
      render(<Button>Subtitles</Button>);

      expect(screen.getByRole("button", { name: "Subtitles" })).not.toHaveAttribute("aria-pressed");
    });
  });
});
