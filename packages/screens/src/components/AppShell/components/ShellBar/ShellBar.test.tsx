import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Home, Tv } from "@keyline-icons/react/fill";
import { describe, expect, it, vi } from "vitest";
import { ShellBar } from "@ValenceScreens/components/AppShell/components/ShellBar/ShellBar";

const PLACES = [
  { value: "home", label: "Home", href: "#home", icon: Home },
  { value: "shows", label: "Shows", href: "#shows", icon: Tv },
];

const draw = (onSelect = vi.fn()) => {
  render(
    <ShellBar
      brand={<span>Valence</span>}
      places={PLACES}
      section="home"
      onSelect={onSelect}
      tools={<span>Tools</span>}
      solidity={0}
    />,
  );

  return onSelect;
};

describe("ShellBar", () => {
  it("offers the places as a menu too, for a window too narrow for the capsule", async () => {
    const onSelect = draw();

    await userEvent.click(screen.getByRole("button", { name: "Places" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Shows" }));

    expect(onSelect).toHaveBeenCalledWith("shows");
  });
});
