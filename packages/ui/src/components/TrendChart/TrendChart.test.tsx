import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { TrendChart } from "@ValenceUI/TrendChart";

describe("TrendChart", () => {
  it("says nothing has been measured where there are no readings", () => {
    render(<TrendChart values={[]} ceiling={100} label="Processor" />);

    expect(screen.getByText("Nothing measured yet.")).toBeInTheDocument();
    expect(screen.queryByRole("img")).toBeNull();
  });
});
