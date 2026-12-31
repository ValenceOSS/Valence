import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ProgressBar } from "@ValenceUI/ProgressBar";

describe("ProgressBar", () => {
  it("counts against what finishing means, not against a hundred", () => {
    render(<ProgressBar label="Scanning Films" value={3} max={12} />);

    const bar = screen.getByRole("progressbar", { name: "Scanning Films" });

    expect(bar).toHaveAttribute("aria-valuenow", "3");
    expect(bar).toHaveAttribute("aria-valuemax", "12");
  });

  it("claims no progress at all when nothing has been counted yet", () => {
    render(<ProgressBar label="Scanning Films" value={null} />);

    expect(screen.getByRole("progressbar", { name: "Scanning Films" })).not.toHaveAttribute(
      "aria-valuenow",
    );
  });
});
