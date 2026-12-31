import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ReadMore } from "@ValenceLabs/core/components/ReadMore/ReadMore";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("ReadMore", () => {
  it("opens a passage cut short", async () => {
    vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(400);
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(100);
    render(
      <ReadMore moreLabel="Read more" lessLabel="Show less">
        A long synopsis
      </ReadMore>,
    );
    const toggle = screen.getByRole("button", { name: "Read more" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(toggle);
    expect(screen.getByRole("button", { name: "Show less" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
  });

  it("offers nothing when the passage fits", () => {
    render(<ReadMore>Short</ReadMore>);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
