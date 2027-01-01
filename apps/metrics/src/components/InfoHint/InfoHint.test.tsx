import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { InfoHint } from "@ValenceMetrics/components/InfoHint/InfoHint";

const NOTE = "A server can have more than one.";

describe("InfoHint", () => {
  it("shows its explanation to a pointer, and puts it away after", async () => {
    render(<InfoHint>{NOTE}</InfoHint>);

    const mark = screen.getByRole("button", { name: NOTE });

    expect(screen.queryByText(NOTE)).not.toBeInTheDocument();

    fireEvent.mouseEnter(mark);

    expect(await screen.findByText(NOTE)).toBeInTheDocument();

    fireEvent.mouseLeave(mark);

    await waitFor(() => {
      expect(screen.queryByText(NOTE)).not.toBeInTheDocument();
    });
  });

  it("shows it for a tap", async () => {
    render(<InfoHint>{NOTE}</InfoHint>);

    fireEvent.click(screen.getByRole("button", { name: NOTE }));

    expect(await screen.findByText(NOTE)).toBeInTheDocument();
  });
});
