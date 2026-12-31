import { render } from "@testing-library/react";
import { Thumbnail } from "@remotion/player";
import { describe, expect, it } from "vitest";
import { NotificationsScene } from "@ValenceLanding/components/HomePage/components/FeatureCard/components/FeatureVisual/components/NotificationsVignette/components/NotificationsScene/NotificationsScene";

/**
 * Draws the scene at one frame of it.
 *
 * @param frame - The frame to draw.
 * @returns What was drawn.
 */
const atFrame = (frame: number) =>
  render(
    <Thumbnail
      component={NotificationsScene}
      durationInFrames={264}
      fps={30}
      compositionWidth={460}
      compositionHeight={340}
      frameToDisplay={frame}
    />,
  );

describe("NotificationsScene", () => {
  it("is acted out once the pointer has done its part, and only until it lets go", () => {
    expect(atFrame(90).container.querySelector("[data-acted]")).not.toBeNull();
    expect(atFrame(214).container.querySelector("[data-acted]")).toBeNull();
  });
});
