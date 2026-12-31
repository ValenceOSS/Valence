import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Skeleton } from "@ValenceUI/Skeleton";

describe("Skeleton", () => {
  it("says nothing to a screen reader by default", () => {
    const { container } = render(<Skeleton />);

    expect(container.firstElementChild).toHaveAttribute("aria-hidden", "true");
  });

  it("says what is coming when it is the one thing standing in for it", () => {
    render(<Skeleton label="Loading the cast" />);

    expect(screen.getByRole("status", { name: "Loading the cast" })).toBeInTheDocument();
  });
});
