import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ShowcaseFace } from "@ValenceLanding/components/HomePage/components/FeatureCard/components/FeatureVisual/components/ShowcaseFace/ShowcaseFace";

describe("ShowcaseFace", () => {
  it("draws somebody outside the household too", () => {
    render(<ShowcaseFace name="Zed" className="size-12" />);

    expect(screen.getByText("Z")).toBeInTheDocument();
  });
});
