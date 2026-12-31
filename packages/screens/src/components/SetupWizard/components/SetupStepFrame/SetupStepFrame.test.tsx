import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SetupStepFrame } from "@ValenceScreens/components/SetupWizard/components/SetupStepFrame/SetupStepFrame";

describe("SetupStepFrame", () => {
  it("moves focus to the heading as the step arrives", () => {
    render(<SetupStepFrame title="Your profile" lead="How you appear." />);

    expect(screen.getByRole("heading", { level: 1 })).toHaveFocus();
  });
});
