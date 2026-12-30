import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MetricsShell } from "@ValenceMetrics/components/MetricsShell/MetricsShell";

vi.mock("next/navigation", () => ({ usePathname: vi.fn(() => "/") }));

describe("MetricsShell", () => {
  it("leads back to the main site from the bar", () => {
    render(
      <MetricsShell starCount={null}>
        <p>The page</p>
      </MetricsShell>,
    );

    expect(screen.getAllByRole("link", { name: "Home" })[0]).toHaveAttribute(
      "href",
      "https://getvalence.app",
    );
  });
});
