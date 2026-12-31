import { render } from "@testing-library/react";
import { Thumbnail } from "@remotion/player";
import { describe, expect, it } from "vitest";
import { WebhooksScene } from "@ValenceLanding/components/HomePage/components/FeatureCard/components/FeatureVisual/components/WebhooksVignette/components/WebhooksScene/WebhooksScene";

/**
 * Draws the scene at one frame of it.
 *
 * @param frame - The frame to draw.
 * @returns What was drawn.
 */
const atFrame = (frame: number) =>
  render(
    <Thumbnail
      component={WebhooksScene}
      durationInFrames={258}
      fps={30}
      compositionWidth={560}
      compositionHeight={440}
      frameToDisplay={frame}
    />,
  );

describe("WebhooksScene", () => {
  it("is acted out once the pointer has done its part, and only until it lets go", () => {
    expect(atFrame(80).container.querySelector("[data-acted]")).not.toBeNull();
    expect(atFrame(204).container.querySelector("[data-acted]")).toBeNull();
  });
});
