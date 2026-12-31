import { render, screen } from "@testing-library/react";
import { Star } from "@keyline-icons/react";
import { describe, expect, it } from "vitest";
import { Badge } from "@ValenceLabs/core/components/Badge/Badge";

describe("Badge", () => {
  it("is read by its label when it has only a mark", () => {
    render(<Badge tone="error" label="Failed" />);
    expect(screen.getByRole("img", { name: "Failed" })).toBeInTheDocument();
  });

  it("spins while working and says so", () => {
    render(<Badge tone="working">Scanning</Badge>);
    expect(screen.getByText("Scanning")).toBeInTheDocument();
    expect(screen.getByLabelText("In progress")).toBeInTheDocument();
  });

  it("shows a mark alone at either size, hidden from readers without a label", () => {
    const { container, rerender } = render(<Badge tone="info" size="md" />);
    expect(container.firstElementChild).toHaveAttribute("aria-hidden", "true");
    rerender(<Badge tone="info" size="sm" icon={Star} label="Starred" />);
    expect(screen.getByRole("img", { name: "Starred" })).toBeInTheDocument();
    rerender(
      <Badge tone="success" icon={null}>
        Done
      </Badge>,
    );
    expect(container.querySelector("svg")).toBeNull();
    rerender(
      <Badge colour="#00ff00" shine>
        Custom
      </Badge>,
    );
    expect(container.firstElementChild).toHaveAttribute("data-soft");
  });
});
