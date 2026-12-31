import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Kbd } from "@ValenceLabs/core/components/Kbd/Kbd";

describe("Kbd", () => {
  it("says keys in words for readers", () => {
    render(<Kbd keys="esc" names={{ esc: "Escape" }} />);
    expect(screen.getByText("Escape")).toHaveClass("sr-only");
  });
});
