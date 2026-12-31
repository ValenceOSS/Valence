import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ElapsedTime } from "@ValenceScreens/components/ElapsedTime/ElapsedTime";

describe("ElapsedTime", () => {
  it("says how long it was, in plain text for anybody who reads the page as text", () => {
    render(<ElapsedTime ms={125_000} />);

    expect(screen.getByText("2 min")).toBeInTheDocument();
    expect(screen.getByText("5 s")).toBeInTheDocument();
  });

  it("says a moment in milliseconds", () => {
    render(<ElapsedTime ms={36} />);

    expect(screen.getByText("36 ms")).toBeInTheDocument();
  });

  it("says a few seconds to a tenth of one", () => {
    render(<ElapsedTime ms={1400} />);

    expect(screen.getByText("1.4 s")).toBeInTheDocument();
  });
});
