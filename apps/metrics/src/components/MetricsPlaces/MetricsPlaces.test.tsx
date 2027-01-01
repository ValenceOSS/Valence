import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MetricsPlaces } from "@ValenceMetrics/components/MetricsPlaces/MetricsPlaces";

describe("MetricsPlaces", () => {
  it("marks the page that is open", () => {
    render(<MetricsPlaces place="/about" onLeave={vi.fn()} />);

    expect(screen.getByRole("link", { name: "About this data" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("draws the page on its way in as chosen", () => {
    const { rerender } = render(<MetricsPlaces place="/" onLeave={vi.fn()} />);

    rerender(<MetricsPlaces place="/about" onLeave={vi.fn()} />);

    expect(screen.getByRole("link", { name: "Statistics" })).not.toHaveAttribute("aria-current");
    expect(screen.getByRole("link", { name: "About this data" })).toHaveAttribute("aria-current");
  });
});
