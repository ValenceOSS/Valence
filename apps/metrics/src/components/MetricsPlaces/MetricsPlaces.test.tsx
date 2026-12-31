import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { usePathname } from "next/navigation";
import { MetricsPlaces } from "@ValenceMetrics/components/MetricsPlaces/MetricsPlaces";

vi.mock("next/navigation", () => ({ usePathname: vi.fn(() => "/") }));

describe("MetricsPlaces", () => {
  it("marks the page that is open", () => {
    vi.mocked(usePathname).mockReturnValue("/about");

    render(<MetricsPlaces />);

    expect(screen.getByRole("link", { name: "About this data" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });
});
