import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { MissingSongRow } from "@ValenceScreens/components/TrackList/components/MissingSongRow/MissingSongRow";

const draw = (changes: Partial<Parameters<typeof MissingSongRow>[0]> = {}) =>
  render(
    <ol>
      <MissingSongRow
        number={2}
        title="Low Tide"
        artist="Mara Quill"
        album="Coastal"
        coverUrl="/api/music/catalogue/named-covers?title=Coastal&artist=Mara+Quill"
        showsAlbum
        showsArtwork
        {...changes}
      />
    </ol>,
  );

describe("MissingSongRow", () => {
  it("names the song itself on its Request button where that asks for the song alone", () => {
    draw({ onChoose: vi.fn(), asksForTheSong: true });

    expect(screen.getByRole("button", { name: "Request Low Tide" })).toBeInTheDocument();
  });

  it("says a song asked for already is requested, offering no Request button", () => {
    draw({ onChoose: vi.fn(), asksForTheSong: true, isRequested: true });

    expect(screen.getByText("Requested")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Request Low Tide" })).not.toBeInTheDocument();
  });

  it("opens its artist and its album when their names are pressed, where they may be", async () => {
    const onArtist = vi.fn();
    const onAlbum = vi.fn();

    draw({ onArtist, onAlbum });
    await userEvent.click(screen.getByRole("button", { name: "Mara Quill" }));
    await userEvent.click(screen.getByRole("button", { name: "Coastal" }));

    expect(onArtist).toHaveBeenCalledOnce();
    expect(onAlbum).toHaveBeenCalledOnce();
  });

  it("finds its album to request when pressed, where somebody may", async () => {
    const onChoose = vi.fn();

    draw({ onChoose });
    await userEvent.click(screen.getByRole("button", { name: "Request the album Low Tide is on" }));

    expect(onChoose).toHaveBeenCalledOnce();
  });

  it("offers nothing to press or open for somebody who may neither ask nor change it", () => {
    draw();

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
