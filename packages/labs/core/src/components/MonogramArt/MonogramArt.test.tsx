import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MonogramArt } from "./MonogramArt";

describe("MonogramArt", () => {
  it("draws the title’s initials", () => {
    render(<MonogramArt title="Christmas Hits" />);

    expect(screen.getByText("CH")).toBeInTheDocument();
  });
});
