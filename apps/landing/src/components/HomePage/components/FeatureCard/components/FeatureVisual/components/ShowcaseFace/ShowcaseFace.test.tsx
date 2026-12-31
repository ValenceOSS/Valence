import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ShowcaseFace } from "./ShowcaseFace";

describe("ShowcaseFace", () => {
  it("draws somebody outside the household too", () => {
    render(<ShowcaseFace name="Zed" className="size-12" />);

    expect(screen.getByText("Z")).toBeInTheDocument();
  });
});
