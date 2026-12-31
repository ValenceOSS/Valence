import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Spinner } from "@ValenceUI/Spinner";

describe("Spinner", () => {
  it("exposes itself as a status region named by its label", () => {
    render(<Spinner label="Loading library" />);

    expect(screen.getByRole("status", { name: "Loading library" })).toBeInTheDocument();
  });

  it("shows how far along something is, still, as a progress bar, where that is known", () => {
    render(<Spinner label="Uploading" progress={0.42} />);

    const bar = screen.getByRole("progressbar", { name: "Uploading" });

    expect(bar).toHaveAttribute("aria-valuenow", "42");
    expect(bar).toHaveAttribute("aria-valuemin", "0");
    expect(bar).toHaveAttribute("aria-valuemax", "100");
    expect(bar).not.toHaveClass("valence-spin");
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("never says it is further along than done, or less than nothing", () => {
    const { rerender } = render(<Spinner label="Uploading" progress={1.4} />);

    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "100");

    rerender(<Spinner label="Uploading" progress={-0.2} />);

    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "0");
  });
});
