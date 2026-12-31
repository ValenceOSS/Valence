import { render } from "@testing-library/react";
import { Thumbnail } from "@remotion/player";
import { describe, expect, it } from "vitest";
import { ApiKeysScene } from "@ValenceLanding/components/HomePage/components/FeatureCard/components/FeatureVisual/components/ApiKeysVignette/components/ApiKeysScene/ApiKeysScene";

/**
 * Draws the scene at one frame of it.
 *
 * @param frame - The frame to draw.
 * @returns What was drawn.
 */
const atFrame = (frame: number) =>
  render(
    <Thumbnail
      component={ApiKeysScene}
      durationInFrames={270}
      fps={30}
      compositionWidth={560}
      compositionHeight={460}
      frameToDisplay={frame}
    />,
  );

describe("ApiKeysScene", () => {
  it("is acted out once the pointer has done its part, and only until it lets go", () => {
    expect(atFrame(94).container.querySelector("[data-acted]")).not.toBeNull();
    expect(atFrame(218).container.querySelector("[data-acted]")).toBeNull();
  });
});
