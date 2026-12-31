import { render } from "@testing-library/react";
import { Thumbnail } from "@remotion/player";
import { describe, expect, it } from "vitest";
import { TerminalScene } from "@ValenceLanding/components/HomePage/components/FeatureCard/components/FeatureVisual/components/TerminalVignette/components/TerminalScene/TerminalScene";

/**
 * Draws the scene at one frame of it.
 *
 * @param frame - The frame to draw.
 * @returns What was drawn.
 */
const atFrame = (frame: number) =>
  render(
    <Thumbnail
      component={TerminalScene}
      durationInFrames={220}
      fps={30}
      compositionWidth={640}
      compositionHeight={288}
      frameToDisplay={frame}
    />,
  );

describe("TerminalScene", () => {
  it("is acted out while the server finishes, and only until it lets go", () => {
    expect(atFrame(58).container.querySelector("[data-acted]")).not.toBeNull();
    expect(atFrame(170).container.querySelector("[data-acted]")).toBeNull();
  });
});
