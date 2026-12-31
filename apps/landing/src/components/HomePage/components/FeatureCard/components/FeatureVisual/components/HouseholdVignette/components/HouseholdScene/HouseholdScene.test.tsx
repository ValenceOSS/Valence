import { render } from "@testing-library/react";
import { Thumbnail } from "@remotion/player";
import { describe, expect, it } from "vitest";
import { HouseholdScene } from "@ValenceLanding/components/HomePage/components/FeatureCard/components/FeatureVisual/components/HouseholdVignette/components/HouseholdScene/HouseholdScene";

/**
 * Draws the scene at one frame of it.
 *
 * @param frame - The frame to draw.
 * @returns What was drawn.
 */
const atFrame = (frame: number) =>
  render(
    <Thumbnail
      component={HouseholdScene}
      durationInFrames={250}
      fps={30}
      compositionWidth={640}
      compositionHeight={288}
      frameToDisplay={frame}
    />,
  );

describe("HouseholdScene", () => {
  it("is acted out once the pointer has done its part, and only until it lets go", () => {
    expect(atFrame(82).container.querySelector("[data-acted]")).not.toBeNull();
    expect(atFrame(200).container.querySelector("[data-acted]")).toBeNull();
  });
});
