import { render } from "@testing-library/react";
import { Thumbnail } from "@remotion/player";
import { describe, expect, it } from "vitest";
import { HdrScene } from "@ValenceLanding/components/HomePage/components/FeatureCard/components/FeatureVisual/components/HdrVignette/components/HdrScene/HdrScene";

const lineAt = (frame: number): string => {
  const { container } = render(
    <Thumbnail
      component={HdrScene}
      durationInFrames={240}
      fps={30}
      compositionWidth={323}
      compositionHeight={182}
      frameToDisplay={frame}
    />,
  );

  return container.querySelector<HTMLElement>(".w-px")?.style.left ?? "";
};

describe("HdrScene", () => {
  it("drags the line across and brings it home to the middle", () => {
    expect(lineAt(0)).toBe("50%");
    expect(Number.parseFloat(lineAt(96))).toBeLessThan(40);
    expect(lineAt(239)).toBe("50%");
  });
});
