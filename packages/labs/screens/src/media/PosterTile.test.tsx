import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { FILMS } from "@ValenceLabs/screens/testing/FILMS";
import { PosterTile } from "@ValenceLabs/screens/media/PosterTile";

const [film] = FILMS;

describe("PosterTile", () => {
  it("links to the title and opens it in place when it can", async () => {
    const onOpen = vi.fn();
    render(<PosterTile film={film} onOpen={onOpen} />);
    await userEvent.click(screen.getByRole("link", { name: /Interstellar/u }));
    expect(onOpen).toHaveBeenCalledWith(film);
  });

  it("leaves its caption out where the page says the title itself", () => {
    render(<PosterTile film={film} caption={false} />);

    expect(screen.getByRole("link", { name: /Interstellar/u })).toBeInTheDocument();
    expect(screen.queryByText("Interstellar")).not.toBeInTheDocument();
  });
});
