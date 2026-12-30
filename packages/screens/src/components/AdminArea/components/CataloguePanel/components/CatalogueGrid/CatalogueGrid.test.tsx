import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { aCatalogueEntry } from "@ValenceClient/testing/aCatalogueEntry";
import { CatalogueGrid } from "./CatalogueGrid";
import type * as Grid from "@ValenceLabs/core/components/VirtualGrid/VirtualGrid";

const askedFor: number[] = [];

vi.mock("@ValenceLabs/core/components/VirtualGrid/VirtualGrid", async (original) => {
  const { VirtualGrid } = await original<typeof Grid>();

  return {
    VirtualGrid: (props: Parameters<typeof VirtualGrid>[0]) => {
      askedFor.push(props.leastCardWidth);

      return <VirtualGrid {...props} />;
    },
  };
});

/**
 * A window as wide as asked: a phone, or one with room.
 */
const aWindow = (hasRoom: boolean) => {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: hasRoom,
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
};

afterEach(() => {
  vi.unstubAllGlobals();
  askedFor.length = 0;
});

const FILM = aCatalogueEntry({ key: "film:1", title: "Held Film" });
const ASKED = aCatalogueEntry({
  key: "film:2",
  title: "Asked Film",
  status: "toApprove",
  requestId: "6ba7b810-9dad-11d1-80b4-00c04fd430c8",
  art: null,
});

/**
 * The grid of two titles, not choosing.
 */
const aGrid = (overrides: Partial<Parameters<typeof CatalogueGrid>[0]> = {}) => {
  const props = {
    entries: [FILM, ASKED],
    size: "medium" as const,
    isSquare: false,
    isChoosing: false,
    chosen: new Set<string>(),
    onChoose: vi.fn(),
    onOpen: vi.fn(),
    ...overrides,
  };

  render(<CatalogueGrid {...props} />);

  return props;
};

describe("CatalogueGrid", () => {
  it("lets cards be narrower on a phone, so two fit across rather than one", () => {
    aWindow(false);
    aGrid();

    expect(askedFor.at(-1)).toBe(130);
  });

  it("keeps the library pages’ card width where there is room", () => {
    aWindow(true);
    aGrid();

    expect(askedFor.at(-1)).toBe(170);
  });

  it("badges each title with where it stands, nobody follows included, and opens one", async () => {
    const { onOpen } = aGrid();

    expect(screen.getByRole("img", { name: "To approve" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Not followed" })).toBeInTheDocument();

    await userEvent.setup().click(screen.getByRole("button", { name: /Held Film/ }));

    expect(onOpen).toHaveBeenCalledWith(FILM);
  });

  it("draws a bar along the foot only while a title is part of the way here", () => {
    aGrid({
      entries: [
        aCatalogueEntry({
          key: "series:1",
          title: "Arriving",
          status: "downloading",
          held: 3,
          total: 10,
        }),
        aCatalogueEntry({ key: "film:3", title: "Here", status: "library", held: 1, total: 1 }),
        aCatalogueEntry({
          key: "series:2",
          title: "Not Yet",
          status: "downloading",
          held: 0,
          total: 8,
        }),
      ],
    });

    expect(screen.getByRole("progressbar", { name: "Downloading · 3 of 10" })).toBeInTheDocument();
    expect(screen.getAllByRole("progressbar")).toHaveLength(1);
    expect(screen.getByRole("img", { name: "Available" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Downloading · 0 of 8" })).toBeInTheDocument();
  });

  it("marks where each title stands without words, saying it in full only to be read out", () => {
    aGrid({
      entries: [
        aCatalogueEntry({
          key: "series:1",
          title: "Arriving",
          status: "downloading",
          held: 3,
          total: 10,
        }),
      ],
    });

    expect(screen.queryByText(/Downloading/)).not.toBeInTheDocument();
    expect(screen.queryByText(/3 of 10/)).not.toBeInTheDocument();
  });

  it("shows how much of a title in the library is here where it is only some of it", () => {
    aGrid({
      entries: [
        aCatalogueEntry({ key: "series:1", title: "Partly", status: "library", held: 1, total: 9 }),
        aCatalogueEntry({ key: "series:2", title: "Wholly", status: "library", held: 9, total: 9 }),
      ],
    });

    expect(screen.getByRole("img", { name: "Available · 1 of 9" })).toHaveTextContent("1 / 9");
    expect(screen.getByRole("img", { name: "Available · 9 of 9" })).not.toHaveTextContent("9");
  });

  it("ticks a title waiting on approval while choosing, and only those", async () => {
    const { onChoose, onOpen } = aGrid({ isChoosing: true });

    expect(screen.queryByRole("checkbox", { name: /Held Film/ })).not.toBeInTheDocument();

    await userEvent.setup().click(screen.getByRole("checkbox", { name: /Asked Film/ }));
    await userEvent.setup().click(screen.getByRole("button", { name: /Asked Film/ }));

    expect(onChoose).toHaveBeenCalledWith("film:2", true);
    expect(onChoose).toHaveBeenCalledTimes(2);
    expect(onOpen).not.toHaveBeenCalled();
  });

  it("sets a display name so devtools can identify it", () => {
    expect(CatalogueGrid.displayName).toBe("CatalogueGrid");
  });
});
