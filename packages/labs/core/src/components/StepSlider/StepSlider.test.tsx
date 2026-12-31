import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { StepSlider } from "@ValenceLabs/core/components/StepSlider/StepSlider";

const steps = [
  { value: "low", label: "Low", detail: "Saves data" },
  { value: "high", label: "High", detail: "Sharpest picture" },
];

describe("StepSlider", () => {
  it("slides between named steps and says the one chosen", async () => {
    const onValueChange = vi.fn();
    render(
      <StepSlider label="Quality" steps={steps} defaultValue="low" onValueChange={onValueChange} />,
    );
    act(() => {
      screen.getByRole("slider", { name: "Quality" }).focus();
    });
    await userEvent.keyboard("{ArrowRight}");
    expect(onValueChange).toHaveBeenCalledWith("high");
    expect(screen.getByText("Sharpest picture")).toBeInTheDocument();
  });
});
