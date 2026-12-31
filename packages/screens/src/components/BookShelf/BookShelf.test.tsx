import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderInAnAddress } from "@ValenceScreens/testing/renderInAnAddress";
import { BookShelf } from "@ValenceScreens/components/BookShelf/BookShelf";
import type { Library } from "@ValenceContracts/schemas/Library";
import { aBookArrangement } from "@ValenceScreens/testing/aBookArrangement";

const fetchLibrariesMock = vi.hoisted(() => vi.fn());
const fetchBooksMock = vi.hoisted(() => vi.fn());
const fetchBookStandingsMock = vi.hoisted(() => vi.fn());
const held = vi.hoisted(() => ({ isKids: false }));

vi.mock("@ValenceClient/profiles/useIsWatchingKids", () => ({
  useIsWatchingKids: () => held.isKids,
}));

vi.mock("@ValenceClient/books/fetchBookStandings", () => ({
  fetchBookStandings: fetchBookStandingsMock,
}));

vi.mock("@ValenceClient/library/fetchLibrary", () => ({
  fetchLibraries: fetchLibrariesMock,
  fetchLibraryItems: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  fetchMediaDetail: vi.fn(),
}));

vi.mock("@ValenceClient/books/fetchBooks", () => ({
  fetchBooks: fetchBooksMock,
  bookCoverUrl: (bookId: string) => `/api/books/${bookId}/cover`,
}));

const aShelf = (over: Partial<Library> = {}): Library => ({
  id: "ff6da66a-4e1b-43c2-ba99-8aa833a422f2",
  name: "Manga",
  kind: "books",
  path: "/media/books",
  itemCount: 0,
  lastScannedAt: null,
  defaultAudioLanguage: null,
  filesAtOnce: null,
  takesRequests: true,
  requestProfileId: null,
  requestPath: null,
  keepsShowsTogether: true,
  higherProfileAsks: "ask",
  coverShape: "square",
  ...over,
});

beforeEach(() => {
  fetchLibrariesMock.mockReset();
  fetchBooksMock.mockReset();
  fetchLibrariesMock.mockResolvedValue([aShelf()]);
  fetchBooksMock.mockResolvedValue([]);
  fetchBookStandingsMock.mockReset().mockResolvedValue([]);
  held.isKids = false;
});

describe("BookShelf", () => {
  it("says a shelf that exists and holds nothing is empty, rather than drawing nothing at all", async () => {
    renderInAnAddress(<BookShelf arrangement={aBookArrangement()} onOpen={vi.fn()} />);

    expect(await screen.findByRole("heading", { name: "Nothing to read yet" })).toBeInTheDocument();
  });

  it("tells that to somebody who cannot fix it as something to ask about", async () => {
    renderInAnAddress(<BookShelf arrangement={aBookArrangement()} onOpen={vi.fn()} />);

    await screen.findByRole("heading", { name: "Nothing to read yet" });

    expect(screen.getByText("Ask the server admin to scan it.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Scan library" })).not.toBeInTheDocument();
  });

  it("pushes an administrator at the two things that would fix it", async () => {
    const manage = vi.fn();

    renderInAnAddress(
      <BookShelf arrangement={aBookArrangement()} onOpen={vi.fn()} onAddLibrary={manage} />,
    );

    await userEvent.click(await screen.findByRole("button", { name: "Scan library" }));

    expect(manage).toHaveBeenCalledTimes(1);
  });

  it("says no library has been added when there is none, which is a different problem", async () => {
    fetchLibrariesMock.mockResolvedValue([]);

    renderInAnAddress(<BookShelf arrangement={aBookArrangement()} onOpen={vi.fn()} />);

    expect(
      await screen.findByRole("heading", { name: "No book libraries yet" }),
    ).toBeInTheDocument();
  });

  it("tells a kids’ profile with no books library calmly that books are not on it", async () => {
    held.isKids = true;
    fetchLibrariesMock.mockResolvedValue([]);

    renderInAnAddress(<BookShelf arrangement={aBookArrangement()} onOpen={vi.fn()} />);

    expect(await screen.findByText("This isn’t on a child profile.")).toBeInTheDocument();
    expect(screen.queryByText("Ask the server admin to add one.")).not.toBeInTheDocument();
  });

  it("draws the shelves once anything is on them", async () => {
    fetchBooksMock.mockResolvedValue([
      {
        id: "4d1b6cf4-2f3e-4b2a-9a0e-1f5a6b7c8d9e",
        libraryId: aShelf().id,
        title: "Berserk",
        layout: "fixed",
        direction: "rightToLeft",
        year: null,
        overview: null,
        genres: null,
        authors: null,
        rating: null,
        hasCover: true,
        chapterCount: 1,
        addedAt: "2026-08-10T00:00:00.000Z",
        updatedAt: "2026-08-10T00:00:00.000Z",
      },
    ]);

    renderInAnAddress(<BookShelf arrangement={aBookArrangement()} onOpen={vi.fn()} />);

    expect(await screen.findByText("Berserk")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Manga" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Nothing to read yet" })).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 2 })).not.toBeInTheDocument();
  });

  describe("with several book libraries", () => {
    const NOVELS = aShelf({ id: "a1b2c3d4-0000-4000-8000-000000000001", name: "Novels" });
    const MANGA = aShelf({ id: "a1b2c3d4-0000-4000-8000-000000000002", name: "Manga" });

    const aBook = (title: string, libraryId: string) => ({
      id: `book-${title}`,
      libraryId,
      title,
      layout: "fixed",
      direction: "leftToRight",
      year: null,
      overview: null,
      genres: null,
      authors: null,
      rating: null,
      hasCover: true,
      chapterCount: 1,
      addedAt: "2026-08-10T00:00:00.000Z",
      updatedAt: "2026-08-10T00:00:00.000Z",
    });

    beforeEach(() => {
      fetchLibrariesMock.mockResolvedValue([NOVELS, MANGA]);
      fetchBooksMock.mockImplementation((libraryId: string) =>
        Promise.resolve(
          libraryId === NOVELS.id ? [aBook("Emma", NOVELS.id)] : [aBook("Berserk", MANGA.id)],
        ),
      );
    });

    it("draws a shelf for each library where none is chosen", async () => {
      renderInAnAddress(<BookShelf arrangement={aBookArrangement()} onOpen={vi.fn()} />);

      expect(await screen.findByText("Emma")).toBeInTheDocument();
      expect(await screen.findByText("Berserk")).toBeInTheDocument();
    });

    it('heads each shelf with its library, since "In library" would not say which', async () => {
      renderInAnAddress(<BookShelf arrangement={aBookArrangement()} onOpen={vi.fn()} />);

      expect(await screen.findByRole("heading", { name: "Novels1" })).toBeInTheDocument();
      expect(await screen.findByRole("heading", { name: "Manga1" })).toBeInTheDocument();
    });

    it("heads nothing where only one library holds anything to read", async () => {
      fetchBooksMock.mockImplementation((libraryId: string) =>
        Promise.resolve(libraryId === NOVELS.id ? [aBook("Emma", NOVELS.id)] : []),
      );

      renderInAnAddress(<BookShelf arrangement={aBookArrangement()} onOpen={vi.fn()} />);

      expect(await screen.findByText("Emma")).toBeInTheDocument();
      expect(screen.queryByRole("heading", { level: 2 })).not.toBeInTheDocument();
    });

    it("keeps to the one library that was chosen", async () => {
      renderInAnAddress(
        <BookShelf arrangement={aBookArrangement()} onOpen={vi.fn()} libraryId={MANGA.id} />,
      );

      expect(await screen.findByText("Berserk")).toBeInTheDocument();
      expect(screen.queryByText("Emma")).not.toBeInTheDocument();
    });

    it("draws every shelf where the library chosen is not a book library", async () => {
      renderInAnAddress(
        <BookShelf arrangement={aBookArrangement()} onOpen={vi.fn()} libraryId="not-a-library" />,
      );

      expect(await screen.findByText("Emma")).toBeInTheDocument();
      expect(await screen.findByText("Berserk")).toBeInTheDocument();
    });
  });

  it("shows only the books of the status chosen", async () => {
    const aBook = (id: string, title: string) => ({
      id,
      libraryId: aShelf().id,
      title,
      layout: "fixed",
      direction: "rightToLeft",
      year: null,
      overview: null,
      genres: null,
      authors: null,
      rating: null,
      hasCover: false,
      chapterCount: 1,
      addedAt: "2026-08-10T00:00:00.000Z",
      updatedAt: "2026-08-10T00:00:00.000Z",
    });

    fetchBooksMock.mockResolvedValue([
      aBook("4d1b6cf4-2f3e-4b2a-9a0e-1f5a6b7c8d9e", "Berserk"),
      aBook("4d1b6cf4-2f3e-4b2a-9a0e-1f5a6b7c8d9f", "Vagabond"),
    ]);
    fetchBookStandingsMock.mockResolvedValue([
      {
        bookId: "4d1b6cf4-2f3e-4b2a-9a0e-1f5a6b7c8d9f",
        status: "paused",
        note: null,
        droppedAt: null,
        updatedAt: "2026-12-08T00:00:00.000Z",
      },
    ]);

    renderInAnAddress(
      <BookShelf arrangement={aBookArrangement({ status: "didNotFinish" })} onOpen={vi.fn()} />,
    );

    expect(await screen.findByText("Vagabond")).toBeInTheDocument();
    expect(screen.queryByText("Berserk")).not.toBeInTheDocument();
  });
});
