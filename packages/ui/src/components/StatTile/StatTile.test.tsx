import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { StatTile } from "@ValenceUI/StatTile";

describe("StatTile", () => {
  it("never draws a bar fuller than full or emptier than empty", () => {
    const { container: over } = render(<StatTile label="CPU" value="140%" fraction={1.4} />);
    const { container: under } = render(<StatTile label="CPU" value="0%" fraction={-0.2} />);

    expect(over.querySelector('[role="presentation"]')).toHaveStyle({ width: "100%" });
    expect(under.querySelector('[role="presentation"]')).toHaveStyle({ width: "0%" });
  });

  it("draws no bar at all for a figure that is not part of anything", () => {
    const { container } = render(<StatTile label="Library" value="144" />);

    expect(container.querySelector('[role="presentation"]')).toBeNull();
  });
});
