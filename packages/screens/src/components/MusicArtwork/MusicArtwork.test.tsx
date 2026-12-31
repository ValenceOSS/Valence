import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MusicArtwork } from "@ValenceScreens/components/MusicArtwork/MusicArtwork";

describe("MusicArtwork", () => {
  it("spins until the picture has loaded, then shows only the picture", () => {
    render(<MusicArtwork src="/slow.webp" label="Slow" />);
    const picture = screen.getByRole("img", { name: "Slow" });

    expect(picture).toHaveClass("opacity-0");
    expect(screen.getByRole("status", { name: "Slow" })).toBeInTheDocument();

    fireEvent.load(picture);

    expect(picture).toHaveClass("opacity-100");
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("stands a note in where there is no picture, still saying what it is", () => {
    render(<MusicArtwork src={null} label="Untitled" />);

    expect(screen.queryByRole("img", { name: "Untitled" })).not.toBeInTheDocument();
    expect(screen.getByText("Untitled")).toBeInTheDocument();
  });

  it("stands the note in where the picture will not load", () => {
    render(<MusicArtwork src="/broken.webp" label="Broken" />);

    fireEvent.error(screen.getByRole("img", { name: "Broken" }));

    expect(screen.queryByRole("img", { name: "Broken" })).not.toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});
