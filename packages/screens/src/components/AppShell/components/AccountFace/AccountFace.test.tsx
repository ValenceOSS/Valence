import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AccountFace } from "@ValenceScreens/components/AppShell/components/AccountFace/AccountFace";

describe("AccountFace", () => {
  it("says the name once to somebody listening, rather than letter by letter", () => {
    const { container } = render(<AccountFace avatar={<span>face</span>} name="Marques" />);

    expect(screen.getByText("Marques")).toHaveClass("sr-only");
    expect(container.querySelector("[aria-hidden]")?.textContent).toBe("Marques");
  });
});
