import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeToggle } from "@ValenceLabs/screens/site/ThemeToggle";

beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
});

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  document.documentElement.removeAttribute("data-theme");
  vi.unstubAllGlobals();
});

/**
 * Draws the switch and lets it settle on the theme the page opens in.
 */
const drawSettled = () =>
  act(async () => {
    render(<ThemeToggle />);
    await Promise.resolve();
  });

describe("ThemeToggle", () => {
  it("sets the page to the theme it opens in", async () => {
    await drawSettled();

    expect(document.documentElement).toHaveAttribute("data-theme", "dark");
    expect(await screen.findByRole("button", { name: "Switch to light mode" })).toBeInTheDocument();
  });

  it("switches the page over and remembers it", async () => {
    await drawSettled();

    await userEvent.click(screen.getByRole("button", { name: "Switch to light mode" }));

    expect(document.documentElement).toHaveAttribute("data-theme", "light");
    expect(window.localStorage.getItem("valence-landing-theme")).toBe("light");
    expect(await screen.findByRole("button", { name: "Switch to dark mode" })).toBeInTheDocument();
  });
});
