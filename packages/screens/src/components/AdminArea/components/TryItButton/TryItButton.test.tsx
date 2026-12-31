import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { TryItButton } from "@ValenceScreens/components/AdminArea/components/TryItButton/TryItButton";

describe("TryItButton", () => {
  it("spins while trying, and cannot be pressed again", () => {
    render(<TryItButton isTrying verdict="working" onTry={vi.fn()} />);

    expect(screen.getByRole("button")).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("button")).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByRole("button").querySelector(".text-success")).toBeNull();
  });

  it("shows a tick after a try that worked, and a cross after one that did not", () => {
    const { rerender } = render(<TryItButton isTrying={false} verdict="working" onTry={vi.fn()} />);

    expect(
      screen.getByRole("button", { name: "Test" }).querySelector(".text-success"),
    ).not.toBeNull();

    rerender(<TryItButton isTrying={false} verdict="failing" onTry={vi.fn()} />);

    expect(
      screen.getByRole("button", { name: "Test" }).querySelector(".text-error"),
    ).not.toBeNull();
  });
});
