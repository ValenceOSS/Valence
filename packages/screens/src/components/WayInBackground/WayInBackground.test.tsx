import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { WayInBackground } from "@ValenceScreens/components/WayInBackground/WayInBackground";

describe("WayInBackground", () => {
  it("draws no picture where there is none, rather than a broken one", () => {
    const { container } = render(<WayInBackground />);

    expect(container.querySelector("img")).toBeNull();
  });

  it("glows in the most vivid colour of the picture pointed at", () => {
    const { container } = render(
      <WayInBackground lights={[{ color: "#808080" }, { color: "#ff0000", weight: 1 }]} />,
    );
    const glow = container.querySelector('[style*="--way-in-glow"]');

    expect(glow?.getAttribute("style")).toContain("--way-in-glow: #ff0000");
  });

  it("glows Valence's own blue where there is no picture to take a colour from", () => {
    const { container } = render(<WayInBackground />);
    const glow = container.querySelector('[style*="--way-in-glow"]');

    expect(glow?.getAttribute("style")).toContain("--way-in-glow: var(--color-accent)");
  });
});
