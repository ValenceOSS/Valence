import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FILMS } from "@ValenceLabs/screens/testing/FILMS";
import { StillTile } from "@ValenceLabs/screens/media/StillTile";

describe("StillTile", () => {
  it("names a film not started by its title alone", () => {
    render(<StillTile film={FILMS[1]} />);
    expect(screen.getByRole("link", { name: "Arrival" })).toBeInTheDocument();
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
  });
});
