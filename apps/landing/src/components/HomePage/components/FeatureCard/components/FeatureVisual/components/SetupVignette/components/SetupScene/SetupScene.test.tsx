import { render } from "@testing-library/react";
import { Thumbnail } from "@remotion/player";
import { describe, expect, it } from "vitest";
import { SetupScene } from "@ValenceLanding/components/HomePage/components/FeatureCard/components/FeatureVisual/components/SetupVignette/components/SetupScene/SetupScene";

/**
 * Draws the scene at one frame of it.
 *
 * @param frame - The frame to draw.
 * @returns What was drawn.
 */
const atFrame = (frame: number) =>
  render(
    <Thumbnail
      component={SetupScene}
      durationInFrames={222}
      fps={30}
      compositionWidth={640}
      compositionHeight={288}
      frameToDisplay={frame}
    />,
  );

describe("SetupScene", () => {
  it("is acted out once the pointer has done its part, and only until it lets go", () => {
    expect(atFrame(60).container.querySelector("[data-acted]")).not.toBeNull();
    expect(atFrame(172).container.querySelector("[data-acted]")).toBeNull();
  });
});
