import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { HomeScreen } from "@ValenceLabs/screens/media/HomeScreen";
import { FILMS } from "@ValenceLabs/screens/testing/FILMS";
import { HOME } from "@ValenceLabs/screens/testing/HOME";

describe("HomeScreen", () => {
  it("opens the featured film for more about it", async () => {
    const onOpen = vi.fn();
    render(<HomeScreen {...HOME} onOpen={onOpen} />);
    await userEvent.click(screen.getByRole("button", { name: "More info" }));
    expect(onOpen).toHaveBeenCalledWith(FILMS[0]);
  });

  it("moves to the next featured film", async () => {
    render(<HomeScreen {...HOME} held />);
    await userEvent.click(screen.getByRole("button", { name: /Arrival/u }));
    expect(screen.getByRole("heading", { level: 1, name: "Arrival" })).toBeInTheDocument();
  });
});
