import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { EmbeddedVideo } from "@ValenceLabs/core/components/EmbeddedVideo/EmbeddedVideo";

describe("EmbeddedVideo", () => {
  it("frames the page, named, and kept to what a player needs", () => {
    render(<EmbeddedVideo label="Northlight" src="https://example.test/live" />);

    const frame = screen.getByTitle("Northlight");

    expect(frame).toHaveAttribute("src", "https://example.test/live");
    expect(frame).toHaveAttribute("sandbox", "allow-scripts allow-same-origin allow-presentation");
  });
});
