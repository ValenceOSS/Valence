import { act, fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { renderInAnAddress } from "@ValenceScreens/testing/renderInAnAddress";
import { ArtistDiscography } from "./ArtistDiscography";
import type { DiscographyRelease } from "@ValenceContracts/schemas/ArtistDiscography";

vi.mock("@ValenceClient/requests/useMayRequestMusic", () => ({ useMayRequestMusic: () => true }));

const fetchAskable = vi.fn((_signal: AbortSignal | null) => new Promise<never>(() => {}));

vi.mock("@ValenceClient/requests/fetchAskable", async (original) => ({
  ...(await original<object>()),
  fetchAskable: (_kind: string, _id: string, signal: AbortSignal | null = null) =>
    fetchAskable(signal),
}));

const aRelease = (
  id: string,
  title: string,
  more: Partial<DiscographyRelease> = {},
): DiscographyRelease => ({
  id: `0b9a8a1c-1b2c-4d3e-8f4a-5b6c7d8e9f${id}`,
  title,
  type: "album",
  year: 2020,
  coverUrl: null,
  albumId: null,
  ...more,
});

const RELEASES = [
  aRelease("01", "Owned Album", { albumId: "album-1" }),
  aRelease("02", "Missing Album", { year: null }),
  aRelease("03", "An EP", { type: "ep" }),
];

describe("ArtistDiscography", () => {
  it("shows the albums at first, marking those in the library", () => {
    renderInAnAddress(<ArtistDiscography releases={RELEASES} />);

    expect(screen.getByRole("region", { name: /Full discography/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Owned Album/ })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Missing AlbumMissing AlbumAlbum" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /An EP/ })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Owned Album/ })).toHaveTextContent(
      "In your library",
    );
  });

  it("reads a missing album ahead once the pointer rests on it, and not one swept past", () => {
    vi.useFakeTimers();

    try {
      renderInAnAddress(<ArtistDiscography releases={RELEASES} />);

      const missing = screen.getByRole("button", { name: "Missing AlbumMissing AlbumAlbum" });

      fireEvent.pointerEnter(missing);
      act(() => {
        vi.advanceTimersByTime(100);
      });
      fireEvent.pointerLeave(missing);
      act(() => {
        vi.advanceTimersByTime(1000);
      });

      expect(fetchAskable).not.toHaveBeenCalled();

      fireEvent.pointerEnter(missing);
      act(() => {
        vi.advanceTimersByTime(300);
      });

      expect(fetchAskable).toHaveBeenCalledTimes(1);

      fireEvent.pointerEnter(screen.getByRole("button", { name: /Owned Album/ }));
      act(() => {
        vi.advanceTimersByTime(300);
      });

      expect(fetchAskable).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it("stops reading an album ahead once another is opened", () => {
    vi.useFakeTimers();
    fetchAskable.mockClear();

    try {
      renderInAnAddress(<ArtistDiscography releases={RELEASES} />);

      fireEvent.pointerEnter(
        screen.getByRole("button", { name: "Missing AlbumMissing AlbumAlbum" }),
      );
      act(() => {
        vi.advanceTimersByTime(300);
      });

      const signal = fetchAskable.mock.calls[0]?.[0];

      expect(signal?.aborted).toBe(false);

      fireEvent.click(screen.getByRole("button", { name: /Owned Album/ }));

      expect(signal?.aborted).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });

  it("draws an album in the library with its own artwork, asking nobody for a cover", () => {
    renderInAnAddress(<ArtistDiscography releases={RELEASES} />);

    expect(screen.getByRole("img", { name: "Owned Album" })).toHaveAttribute(
      "src",
      expect.stringContaining("/api/music/albums/album-1/artwork"),
    );
  });

  it("opens an album in the library, and asks for one that is not", async () => {
    renderInAnAddress(<ArtistDiscography releases={RELEASES} />);

    await userEvent.click(screen.getByRole("button", { name: "Missing AlbumMissing AlbumAlbum" }));

    expect(window.location.search).toContain("ask=");

    window.history.replaceState(null, "", "/");

    await userEvent.click(screen.getByRole("button", { name: "Request Missing Album" }));

    expect(window.location.search).toContain("ask=");

    await userEvent.click(screen.getByRole("button", { name: /Owned Album/ }));

    expect(window.location.search).toContain("album-1");
  });

  it("shows every release where there are no albums", () => {
    renderInAnAddress(<ArtistDiscography releases={[aRelease("03", "An EP", { type: "ep" })]} />);

    expect(screen.getByRole("button", { name: "An EPAn EP2020 · EP" })).toBeInTheDocument();
  });

  it("sets a display name so devtools can identify it", () => {
    expect(ArtistDiscography.displayName).toBe("ArtistDiscography");
  });
});
