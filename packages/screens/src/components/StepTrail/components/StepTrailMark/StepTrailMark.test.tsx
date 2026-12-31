import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { StepTrailMark } from "@ValenceScreens/components/StepTrail/components/StepTrailMark/StepTrailMark";

/**
 * The status the mark draws its ring with.
 */
const statusIn = (container: HTMLElement): string | null | undefined =>
  container.querySelector("[data-status]")?.getAttribute("data-status");

describe("StepTrailMark", () => {
  it("waits for a step still to come, and for one that waits on somebody", () => {
    expect(statusIn(render(<StepTrailMark kind="waiting" />).container)).toBe("pending");
    expect(statusIn(render(<StepTrailMark kind="locked" />).container)).toBe("pending");
  });
});
