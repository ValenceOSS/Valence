import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { StepperChecklist } from "@ValenceLabs/core/components/StepperChecklist/StepperChecklist";

const steps = [
  {
    value: "library",
    label: "Add a library",
    detail: "Point at your films",
    action: "Add library",
  },
  { value: "people", label: "Invite people", detail: "Share with family", action: "Invite" },
];

describe("StepperChecklist", () => {
  it("starts a step and counts those done", async () => {
    const onStart = vi.fn();
    render(
      <StepperChecklist
        label="Get started"
        steps={steps}
        done={["library"]}
        onStart={onStart}
        countText={(done, total) => `${done} of ${total} done`}
      />,
    );
    expect(screen.getByText("1 of 2 done")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /Invite people/u }));
    expect(onStart).toHaveBeenCalledWith("people");
  });
});
