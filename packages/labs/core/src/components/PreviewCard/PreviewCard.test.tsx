import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PreviewCard } from "@ValenceLabs/core/components/PreviewCard/PreviewCard";

describe("PreviewCard", () => {
  it("shows more about what it is over", async () => {
    render(
      <PreviewCard detail="Directed by Michael Mann" defaultOpen>
        <span>Heat</span>
      </PreviewCard>,
    );
    expect(screen.getByText("Heat")).toBeInTheDocument();
    expect(await screen.findByText("Directed by Michael Mann")).toBeInTheDocument();
  });
});
