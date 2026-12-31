import { QueryClient } from "@tanstack/react-query";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { adminQueries } from "@ValenceClient/query/adminQueries";
import { musicQueries } from "@ValenceClient/query/musicQueries";
import { renderWithAnswers } from "@ValenceScreens/testing/renderWithAnswers";
import { MergeArtistsDialog } from "@ValenceScreens/components/MusicPage/components/ArtistView/components/MergeArtistsDialog/MergeArtistsDialog";

const { merging, separating, watching } = vi.hoisted(() => ({
  merging: vi.fn((_artistId: string, _otherIds: readonly string[]) => Promise.resolve(null)),
  separating: vi.fn((_artistId: string, _name: string) => Promise.resolve({ jobId: "job-1" })),
  watching: vi.fn((_libraryId: string, _kind: string, _jobId: string) => Promise.resolve()),
}));

vi.mock("@ValenceClient/admin/mergeArtists", () => ({ mergeArtists: merging }));
vi.mock("@ValenceClient/admin/separateArtistAlias", () => ({ separateArtistAlias: separating }));
vi.mock("@ValenceScreens/components/AdminArea/scanCoordinator", () => ({ watchJob: watching }));

const LIBRARY = "00000000-0000-4000-8000-0000000000aa";

const OTHER_LIBRARY = "00000000-0000-4000-8000-0000000000bb";

/**
 * An artist as the artists list sends it.
 *
 * @param id - Its id.
 * @param name - Its name.
 * @param libraryId - Its library.
 * @returns The artist.
 */
const anArtist = (id: string, name: string, libraryId = LIBRARY) => ({
  id,
  libraryId,
  name,
  hasImage: false,
  imageAlbumId: null,
  albumCount: 1,
  trackCount: 3,
  isFavourite: false,
});

const KEPT = anArtist("00000000-0000-4000-8000-000000000001", "Ossian Grey");

/**
 * A cache already holding the library's artists and the names merged into the one kept.
 *
 * @param aliases - The names merged into it.
 * @returns The cache.
 */
const answers = (aliases: string[] = []) => {
  const cache = new QueryClient({ defaultOptions: { queries: { retry: false } } });

  cache.setQueryData(musicQueries.artists(false).queryKey, [
    KEPT,
    anArtist("00000000-0000-4000-8000-000000000002", "Zed"),
    anArtist("00000000-0000-4000-8000-000000000003", "O. Grey"),
    anArtist("00000000-0000-4000-8000-000000000004", "Grey Elsewhere", OTHER_LIBRARY),
  ]);
  cache.setQueryData(adminQueries.artistAliases(KEPT.id).queryKey, aliases);

  return cache;
};

describe("MergeArtistsDialog", () => {
  it("offers only the library’s artists that look like another name, and merges the ones chosen", async () => {
    const onClose = vi.fn();
    const user = userEvent.setup({ delay: null });

    renderWithAnswers(<MergeArtistsDialog artist={KEPT} onClose={onClose} />, answers());

    expect(screen.queryByRole("button", { name: /Grey Elsewhere/u })).toBeNull();
    expect(screen.queryByRole("button", { name: /Zed/u })).toBeNull();
    expect(screen.getByRole("button", { name: "Merge" })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: /O\. Grey/u }));
    await user.click(screen.getByRole("button", { name: "Merge" }));

    await waitFor(() => {
      expect(onClose).toHaveBeenCalled();
    });
    expect(merging).toHaveBeenCalledWith(KEPT.id, ["00000000-0000-4000-8000-000000000003"]);
  });

  it("narrows the artists to what is typed", async () => {
    const user = userEvent.setup({ delay: null });

    renderWithAnswers(<MergeArtistsDialog artist={KEPT} onClose={vi.fn()} />, answers());

    await user.type(screen.getByRole("searchbox"), "ze");

    expect(screen.getByRole("button", { name: /Zed/u })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /O\. Grey/u })).toBeNull();
  });

  it("separates a name merged earlier, following the songs being read again", async () => {
    const user = userEvent.setup({ delay: null });

    renderWithAnswers(
      <MergeArtistsDialog artist={KEPT} onClose={vi.fn()} />,
      answers(["Grey, Ossian"]),
    );

    expect(screen.getByRole("heading", { name: "Also credited as" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Separate Grey, Ossian" }));

    await waitFor(() => {
      expect(watching).toHaveBeenCalledWith(LIBRARY, "library.readAgain", "job-1");
    });
    expect(separating).toHaveBeenCalledWith(KEPT.id, "Grey, Ossian");
  });
});
