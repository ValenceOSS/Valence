import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { chooseTheme, chosenTheme } from "@ValenceClient/shell/theme";
import { WayInThemeButton } from "@ValenceScreens/components/WayInThemeButton/WayInThemeButton";

afterEach(() => {
  chooseTheme("system");
});

describe("WayInThemeButton", () => {
  it("names the theme chosen now", () => {
    render(<WayInThemeButton />);

    expect(screen.getByRole("button", { name: "Theme: System" })).toBeInTheDocument();
  });

  it("moves on to the next theme each time it is pressed", async () => {
    const actor = userEvent.setup();
    render(<WayInThemeButton />);

    await actor.click(screen.getByRole("button", { name: "Theme: System" }));
    expect(chosenTheme()).toBe("light");

    await actor.click(screen.getByRole("button", { name: "Theme: Light" }));
    expect(chosenTheme()).toBe("dark");
  });
});
