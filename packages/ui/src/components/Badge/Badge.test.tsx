import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Badge } from "@ValenceUI/Badge";

/**
 * The badge saying something, found from its words, which it may wrap in a shimmer or trim to the
 * height of its figures.
 *
 * @param text - What the badge says.
 * @returns The badge.
 */
const badgeOf = (text: string): HTMLElement => {
  const found = screen.getByText(text);

  return found.closest<HTMLElement>("span.inline-flex") ?? found;
};

describe("Badge", () => {
  it("paints a fact that is wrong differently from one that is merely notable", () => {
    render(<Badge tone="danger">NVENC</Badge>);

    expect(badgeOf("NVENC")).toHaveClass("bg-danger/15", "text-danger");
  });

  it("says how a settled outcome went with a solid mark after its words", () => {
    const { container } = render(
      <>
        <Badge tone="success">Done</Badge>
        <Badge tone="warning">Slow</Badge>
        <Badge tone="danger">Failed</Badge>
        <Badge tone="waiting">Queued</Badge>
      </>,
    );

    for (const text of ["Done", "Slow", "Failed", "Queued"]) {
      expect(badgeOf(text).firstChild?.textContent).toBe(text);
      expect(badgeOf(text).lastElementChild?.tagName.toLowerCase()).toBe("svg");
    }

    expect(container.querySelectorAll("svg")).toHaveLength(4);
  });

  it("draws no mark for a tone that is only a fact", () => {
    render(<Badge tone="quiet">4K</Badge>);

    expect(badgeOf("4K").querySelector("svg")).toBeNull();
  });

  it("spins while something is in progress, and not once it has settled", () => {
    render(
      <>
        <Badge tone="busy">Running</Badge>
        <Badge tone="success">Done</Badge>
      </>,
    );

    expect(screen.getAllByRole("status")).toHaveLength(1);
    expect(badgeOf("Running")).toContainElement(screen.getByRole("status"));
    expect(badgeOf("Running").lastElementChild).toBe(screen.getByRole("status"));
  });
});
