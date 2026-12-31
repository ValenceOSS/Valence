import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Alert } from "@ValenceLabs/core/components/Alert/Alert";

describe("Alert", () => {
  it("announces an error at once", () => {
    render(
      <Alert tone="error" title="Could not reach the server">
        Check it is running.
      </Alert>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Could not reach the server");
    expect(screen.getByText("Check it is running.")).toBeInTheDocument();
  });

  it("says a quiet note without interrupting", () => {
    render(<Alert title="Scans run nightly" />);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByText("Scans run nightly")).toBeInTheDocument();
  });

  it("offers its action", async () => {
    const onPress = vi.fn();
    render(
      <Alert tone="warning" title="Disk almost full" action={{ label: "Free space", onPress }} />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Free space" }));
    expect(onPress).toHaveBeenCalledOnce();
  });
});
