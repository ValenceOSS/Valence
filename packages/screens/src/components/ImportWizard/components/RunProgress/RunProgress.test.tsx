import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { aMediaImportRun } from "@ValenceScreens/components/ImportWizard/aMediaImportRun";
import { RunProgress } from "@ValenceScreens/components/ImportWizard/components/RunProgress/RunProgress";

describe("RunProgress", () => {
  it("says it is getting ready before it has said anything, and stops when asked", async () => {
    const onCancel = vi.fn();

    render(<RunProgress run={aMediaImportRun()} onCancel={onCancel} />);
    await userEvent.click(screen.getByRole("button", { name: "Stop" }));

    expect(screen.getByLabelText("Preparing")).toBeInTheDocument();
    expect(onCancel).toHaveBeenCalledOnce();
  });
});
