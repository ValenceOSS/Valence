import { render } from "@testing-library/react";
import { Thumbnail } from "@remotion/player";
import { describe, expect, it } from "vitest";
import { ContractScene } from "@ValenceLanding/components/HomePage/components/FeatureCard/components/FeatureVisual/components/ContractVignette/components/ContractScene/ContractScene";

/**
 * Draws the scene at one frame of it.
 *
 * @param frame - The frame to draw.
 * @returns What was drawn.
 */
const atFrame = (frame: number) =>
  render(
    <Thumbnail
      component={ContractScene}
      durationInFrames={246}
      fps={30}
      compositionWidth={640}
      compositionHeight={288}
      frameToDisplay={frame}
    />,
  );

describe("ContractScene", () => {
  it("is acted out once the pointer has done its part, and only until it lets go", () => {
    expect(atFrame(76).container.querySelector("[data-acted]")).not.toBeNull();
    expect(atFrame(194).container.querySelector("[data-acted]")).toBeNull();
  });
});
