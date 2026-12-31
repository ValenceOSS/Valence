import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { CoverCarousel } from "@ValenceScreens/components/AdminArea/components/AudiobookMatchDialog/components/CoverCarousel/CoverCarousel";

const CHOICES = ["own", "this", "other"].map((key) => ({
  key,
  src: `https://images.example/${key}.jpg`,
  caption: `Caption ${key}`,
  label: `Cover ${key}`,
}));

/**
 * Draws the carousel with one cover chosen.
 *
 * @param chosen - The cover chosen.
 * @returns The spy told what is chosen next.
 */
const draw = (chosen: string) => {
  const onChoose = vi.fn();

  render(<CoverCarousel label="Cover" choices={CHOICES} chosen={chosen} onChoose={onChoose} />);

  return onChoose;
};

describe("CoverCarousel", () => {
  it("chooses a cover pressed", async () => {
    const onChoose = draw("own");

    await userEvent.click(screen.getByRole("button", { name: "Cover other" }));

    expect(onChoose).toHaveBeenCalledWith("other");
  });

  it("steps to the cover either side by its arrows, which stop at the ends", async () => {
    const onChoose = draw("own");

    expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled();

    await userEvent.click(screen.getByRole("button", { name: "Next" }));

    expect(onChoose).toHaveBeenCalledWith("this");
  });

  it("steps by the arrow keys", async () => {
    const onChoose = draw("this");

    screen.getByRole("button", { name: "Cover this" }).focus();
    await userEvent.keyboard("{ArrowLeft}");

    expect(onChoose).toHaveBeenCalledWith("own");
  });
});
