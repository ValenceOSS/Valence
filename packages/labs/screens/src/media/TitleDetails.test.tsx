import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FILMS } from "@ValenceLabs/screens/testing/FILMS";
import { TitleDetails } from "@ValenceLabs/screens/media/TitleDetails";

const [film] = FILMS;

describe("TitleDetails", () => {
  it("offers to start again only where the film was part watched", () => {
    const { rerender } = render(<TitleDetails film={film} />);
    expect(screen.getByRole("button", { name: "Play from the beginning" })).toBeInTheDocument();
    rerender(<TitleDetails film={FILMS[1]} />);
    expect(
      screen.queryByRole("button", { name: "Play from the beginning" }),
    ).not.toBeInTheDocument();
  });
});
