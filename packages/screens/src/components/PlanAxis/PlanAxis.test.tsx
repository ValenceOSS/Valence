import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PlanAxis } from "@ValenceScreens/components/PlanAxis/PlanAxis";

const draw = (axis: Parameters<typeof PlanAxis>[0]) =>
  render(
    <dl>
      <PlanAxis {...axis} />
    </dl>,
  );

describe("PlanAxis", () => {
  it("writes a burn-in as words", () => {
    draw({ name: "Subtitles", kind: "burnIn", reason: null });

    expect(screen.getByText("burn in")).toBeInTheDocument();
  });

  it("says it is deciding while the plan is still being worked out", () => {
    draw({ name: "Video", kind: null, reason: null });

    expect(screen.getByText("deciding")).toBeInTheDocument();
  });
});
