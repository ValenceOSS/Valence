import { act, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { worked } from "@ValenceLabs/core/components/Toast/worked";
import { Toaster } from "@ValenceLabs/core/components/Toaster/Toaster";

describe("Toaster", () => {
  it("shows the toasts sent to it", async () => {
    render(<Toaster where="toaster-test" contained label="Notifications" />);
    act(() => {
      worked("Library scanned", { where: "toaster-test" });
    });
    expect(await screen.findByText("Library scanned")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: /Notifications/u })).toBeInTheDocument();
  });
});
