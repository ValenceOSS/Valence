import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ContentAdvisory } from "@ValenceScreens/components/VideoPlayer/components/ContentAdvisory/ContentAdvisory";

describe("ContentAdvisory", () => {
  it("says what a title is rated and contains while it is the moment to", () => {
    render(
      <ContentAdvisory
        certification="15"
        region="GB"
        advisories={["violence", "language"]}
        isShown
      />,
    );

    expect(screen.getByText("Contains violence and strong language")).toBeInTheDocument();
  });

  it("says nothing once the moment has passed", () => {
    render(
      <ContentAdvisory certification="15" region="GB" advisories={["violence"]} isShown={false} />,
    );

    expect(screen.queryByText(/Contains/u)).not.toBeInTheDocument();
  });
});
