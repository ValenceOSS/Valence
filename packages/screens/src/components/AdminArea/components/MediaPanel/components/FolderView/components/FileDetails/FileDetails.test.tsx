import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CacheScope } from "@ValenceClient/testing/CacheScope";
import { FileDetails } from "./FileDetails";

vi.mock("@ValenceClient/admin/fetchFolderMeasure", () => ({
  fetchFolderMeasure: () =>
    Promise.resolve({ sizeBytes: 0, files: 0, folders: 0, isPartial: false }),
}));

const FILE = {
  name: "A film.mkv",
  path: "/films/A film.mkv",
  isFolder: false,
  sizeBytes: 2048,
  modifiedAt: null,
  mediaId: null,
};

/**
 * Makes the screen as wide as asked, as a media query reads it.
 *
 * @param isWide - Whether it is wide enough for a pane beside the list.
 */
const screenIs = (isWide: boolean) => {
  vi.stubGlobal(
    "matchMedia",
    vi.fn((query: string) => ({
      matches: isWide,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );
};

/**
 * Draws the details of what is chosen.
 *
 * @param selected - What is chosen.
 */
const draw = (selected: readonly (typeof FILE)[]) =>
  render(
    <FileDetails
      kind="movies"
      where={{ name: "Films", path: "/films", holds: 1 }}
      selected={selected}
      shownPath={(path) => path}
      onClear={vi.fn()}
    />,
    { wrapper: CacheScope },
  );

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("FileDetails", () => {
  it("says what the open folder holds while nothing is chosen", () => {
    draw([]);

    expect(screen.getByText(/Choose a file or folder to see more/)).toBeInTheDocument();
  });

  it("tells about the one thing chosen, and where it sits", () => {
    draw([FILE]);

    expect(screen.queryByText(/Choose a file or folder to see more/)).not.toBeInTheDocument();
    expect(screen.getByText("Size")).toBeInTheDocument();
  });

  it("says where a hard-linked file came from, and that it shares its space, on rows of their own", () => {
    screenIs(true);
    render(
      <FileDetails
        kind="music"
        where={{ name: "Music", path: "/music", holds: 1 }}
        selected={[
          {
            ...FILE,
            name: "01.flac",
            path: "/music/01.flac",
            origin: { source: "disk", via: null, link: "linked" },
          },
        ]}
        shownPath={(path) => path}
        onClear={vi.fn()}
      />,
      { wrapper: CacheScope },
    );

    expect(screen.getByText("Found on disk")).toBeInTheDocument();
    expect(screen.getByText("Linked")).toBeInTheDocument();
    expect(screen.queryByText(/Linked to another copy/)).not.toBeInTheDocument();
  });
});
