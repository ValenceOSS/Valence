import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useShell } from "@ValenceClient/shell/useShell";

describe("useShell", () => {
  it("refuses to guess where there is no shell above it", () => {
    expect(() => render(<Loose />)).toThrow(/outside the application shell/);

    expect(screen.queryByText("never drawn")).not.toBeInTheDocument();
  });
});

/**
 * A page rendered where no shell is, which is a routing mistake rather than a state to render.
 */
const Loose = () => {
  useShell();

  return <p>never drawn</p>;
};

Loose.displayName = "Loose";
