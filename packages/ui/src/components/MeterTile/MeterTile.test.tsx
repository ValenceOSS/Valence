import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MeterTile } from "@ValenceUI/MeterTile";

describe("MeterTile", () => {
  it("draws no meter without a fraction", () => {
    const { container } = render(<MeterTile label="Graphics" value="—" />);

    expect(container.querySelector("span[aria-hidden].flex")).toBeNull();
  });
});
