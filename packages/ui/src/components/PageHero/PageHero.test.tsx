import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PageHero } from "@ValenceUI/PageHero";

describe("PageHero", () => {
  it("names the page, with the words that matter most set apart", () => {
    render(<PageHero eyebrow="Changelog" lead="What is" accent="new" trail="in Valence" />);

    expect(
      screen.getByRole("heading", { level: 1, name: "What is new in Valence" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Changelog")).toBeInTheDocument();
  });
});
