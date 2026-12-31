import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FormattedNumber } from "@ValenceLabs/core/components/FormattedNumber/FormattedNumber";

describe("FormattedNumber", () => {
  it("writes the number in the format it is given", () => {
    render(<FormattedNumber value={0.25} format={{ style: "percent" }} />);

    expect(screen.getByText("25%")).toBeInTheDocument();
  });
});
