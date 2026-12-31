import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { VirtualStack } from "@ValenceLabs/core/components/VirtualStack/VirtualStack";

describe("VirtualStack", () => {
  it("draws the first blocks before anything has been measured", () => {
    render(
      <VirtualStack count={3} keyOf={(at) => `row-${at.toString()}`} estimatedHeight={300}>
        {(at) => <p>{`Row ${(at + 1).toString()}`}</p>}
      </VirtualStack>,
    );

    expect(screen.getByText("Row 1")).toBeInTheDocument();
    expect(screen.getByText("Row 3")).toBeInTheDocument();
  });
});
