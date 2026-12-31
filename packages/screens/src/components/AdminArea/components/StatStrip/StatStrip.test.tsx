import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { StatStrip } from "@ValenceScreens/components/AdminArea/components/StatStrip/StatStrip";

describe("StatStrip", () => {
  it("draws a meter for a figure that is part of something larger", () => {
    render(<StatStrip stats={[{ label: "Memory", value: "8 GB", fraction: 0.5 }]} />);

    expect(screen.getByRole("progressbar", { name: "Memory" })).toHaveAttribute(
      "aria-valuenow",
      "50",
    );
  });

  it("draws recent readings in place of a meter where there are some", () => {
    render(
      <StatStrip stats={[{ label: "CPU", value: "40%", fraction: 0.4, trend: [10, 40, 30] }]} />,
    );

    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Recent CPU readings" })).toBeInTheDocument();
  });
});
