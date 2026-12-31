import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Skeleton } from "@ValenceLabs/core/components/Skeleton/Skeleton";

describe("Skeleton", () => {
  it("says what is loading when it has a label", () => {
    render(<Skeleton label="Loading films" />);
    expect(screen.getByRole("status", { name: "Loading films" })).toBeInTheDocument();
  });

  it("is hidden from readers without one", () => {
    const { container } = render(<Skeleton shape="text" lines={3} />);
    expect(container.firstElementChild).toHaveAttribute("aria-hidden", "true");
  });
});
