import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DialogSection } from "@ValenceScreens/components/DialogSection/DialogSection";

describe("DialogSection", () => {
  it("names itself by its heading, and draws the heading inside", () => {
    render(<DialogSection heading="Synopsis">A story.</DialogSection>);

    expect(screen.getByRole("region", { name: "Synopsis" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Synopsis" })).toBeInTheDocument();
    expect(screen.getByText("A story.")).toBeInTheDocument();
  });
});
