import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { VirtualGrid } from "@ValenceLabs/core/components/VirtualGrid/VirtualGrid";

describe("VirtualGrid", () => {
  it("draws the things it is asked for, under the label it is given", () => {
    render(
      <VirtualGrid count={3} label="Library items" leastCardWidth={170} rowHeight={300}>
        {(at) => <p key={at}>{`Card ${(at + 1).toString()}`}</p>}
      </VirtualGrid>,
    );

    expect(screen.getByLabelText("Library items")).toBeInTheDocument();
    expect(screen.getByText("Card 1")).toBeInTheDocument();
  });
});
