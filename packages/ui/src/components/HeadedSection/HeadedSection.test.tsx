import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { HeadedSection } from "@ValenceUI/HeadedSection";

describe("HeadedSection", () => {
  it("is a region named by its heading", () => {
    render(
      <HeadedSection title="Top sources">
        <p>Content</p>
      </HeadedSection>,
    );

    expect(screen.getByRole("region", { name: "Top sources" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Top sources" })).toBeInTheDocument();
    expect(screen.getByText("Content")).toBeInTheDocument();
  });
});
