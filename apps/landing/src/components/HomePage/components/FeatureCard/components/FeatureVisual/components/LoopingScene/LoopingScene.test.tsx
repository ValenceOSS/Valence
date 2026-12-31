import { render, screen } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import { useCurrentFrame } from "remotion";
import { describe, expect, it } from "vitest";
import { LoopingScene } from "@ValenceLanding/components/HomePage/components/FeatureCard/components/FeatureVisual/components/LoopingScene/LoopingScene";

/**
 * A scene that says which frame it is drawn at.
 */
const SaysItsFrame = () => <span>frame {useCurrentFrame().toString()}</span>;

SaysItsFrame.displayName = "SaysItsFrame";

describe("LoopingScene", () => {
  it("holds one telling frame still for somebody who asked for less motion", () => {
    render(
      <MotionConfig reducedMotion="always">
        <LoopingScene scene={SaysItsFrame} frames={240} anchor="right" still={120} />
      </MotionConfig>,
    );

    expect(screen.getByText("frame 120")).toBeInTheDocument();
  });
});
