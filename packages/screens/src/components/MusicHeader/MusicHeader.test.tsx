import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MusicHeader } from "@ValenceScreens/components/MusicHeader/MusicHeader";

describe("MusicHeader", () => {
  it("draws its artists across the banner in place of its cover, where it has them", () => {
    render(
      <MusicHeader
        eyebrow="Station"
        title="Sleep Theory Radio"
        artwork={<span>Cover</span>}
        faces={[
          { src: null, label: "Sleep Theory" },
          { src: null, label: "Wind Walkers" },
        ]}
      />,
    );

    expect(screen.queryByText("Cover")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Sleep Theory Radio" })).toBeInTheDocument();
  });
});
