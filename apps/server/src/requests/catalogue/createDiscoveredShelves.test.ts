import { describe, expect, it, vi } from "vitest";
import { NO_DISCOVERY } from "@ValenceServer/requests/catalogue/NO_DISCOVERY";
import type { MediaRequestKind } from "@ValenceContracts/schemas/MediaRequest";
import { troubleWatch } from "@ValenceServer/sources/troubleWatch";
import { createDiscoveredShelves } from "@ValenceServer/requests/catalogue/createDiscoveredShelves";

const aMatch = (title: string) => ({
  externalId: title,
  kind: "movie" as const,
  title,
  year: null,
  overview: null,
  posterUrl: null,
});

const sourcesReading = (title: () => string) => {
  const browse = vi.fn(() => Promise.resolve({ matches: [aMatch(title())], hasMore: false }));
  const charts = vi.fn(() => Promise.resolve({ albums: [], artists: [] }));
  const bookShelves = vi.fn(() => Promise.resolve([]));

  return { sources: { ...NO_DISCOVERY, browse, charts, bookShelves }, browse, charts, bookShelves };
};

const VIDEO: ReadonlySet<MediaRequestKind> = new Set(["film", "series"]);

const EVERYTHING: ReadonlySet<MediaRequestKind> = new Set([
  "film",
  "series",
  "album",
  "artist",
  "book",
  "bookSeries",
]);

describe("createDiscoveredShelves", () => {
  it("reads the shelves once and answers from them after", async () => {
    const { sources, browse } = sourcesReading(() => "Arrival");
    const shelves = createDiscoveredShelves(sources);

    await shelves.read({ video: true, music: false }, VIDEO);
    const again = await shelves.read({ video: true, music: false }, VIDEO);

    expect(again.shelves[0]?.titles[0]?.title).toBe("Arrival");
    expect(browse).toHaveBeenCalledTimes(6);
  });

  it("never asks for music or books a server takes no requests for", async () => {
    const { sources, charts, bookShelves } = sourcesReading(() => "Arrival");

    await createDiscoveredShelves(sources).read({ video: true, music: true }, VIDEO);

    expect(charts).not.toHaveBeenCalled();
    expect(bookShelves).not.toHaveBeenCalled();
  });

  it("asks for music and books where the server takes requests for them", async () => {
    const { sources, charts, bookShelves } = sourcesReading(() => "Arrival");

    await createDiscoveredShelves(sources).read({ video: true, music: true }, EVERYTHING);

    expect(charts).toHaveBeenCalled();
    expect(bookShelves).toHaveBeenCalled();
  });

  it("never asks for films or series a server takes no requests for", async () => {
    const { sources, browse, bookShelves } = sourcesReading(() => "Arrival");
    const books: ReadonlySet<MediaRequestKind> = new Set(["book", "bookSeries"]);
    const shelves = createDiscoveredShelves(sources);

    await shelves.read({ video: true, music: true }, books);
    await shelves.refresh(books);

    expect(browse).not.toHaveBeenCalled();
    expect(bookShelves).toHaveBeenCalled();
  });

  it("refreshes what it holds, so the next read has the new shelves without waiting", async () => {
    let title = "Arrival";
    const { sources } = sourcesReading(() => title);
    const shelves = createDiscoveredShelves(sources);

    await shelves.read({ video: true, music: true }, VIDEO);
    title = "Dune";
    await shelves.refresh(VIDEO);

    const read = await shelves.read({ video: true, music: true }, VIDEO);

    expect(read.shelves[0]?.titles[0]?.title).toBe("Dune");
  });

  it("refreshes each set of shelves the server could be asked for, once", async () => {
    const { sources, browse } = sourcesReading(() => "Arrival");

    await createDiscoveredShelves(sources).refresh(VIDEO);

    expect(browse).toHaveBeenCalledTimes(6);
  });

  it("brings in the new shelves of every catalogue that answers while another is failing", async () => {
    let isFailing = false;
    let title = "Arrival";
    const { sources } = sourcesReading(() => title);
    const failing = {
      ...sources,
      studios: () => {
        if (isFailing) {
          troubleWatch.report({ source: "TMDB", reason: "unreachable" });

          return Promise.resolve([]);
        }

        return Promise.resolve([
          { id: "2", name: "A studio", logoUrl: "logo", lightLogoUrl: "logo" },
        ]);
      },
    };
    const shelves = createDiscoveredShelves(failing);

    await shelves.read({ video: true, music: false }, VIDEO);
    isFailing = true;
    title = "Dune";
    await shelves.refresh(VIDEO);

    const read = await shelves.read({ video: true, music: false }, VIDEO);

    expect(read.shelves[0]?.titles[0]?.title).toBe("Dune");
    expect(read.studios.map((studio) => studio.id)).toEqual(["2"]);
  });

  it("keeps what the other catalogues gave where one fails and has never answered", async () => {
    const { sources } = sourcesReading(() => "Arrival");
    const failing = {
      ...sources,
      studios: () => {
        troubleWatch.report({ source: "TMDB", reason: "unreachable" });

        return Promise.resolve([]);
      },
    };
    const shelves = createDiscoveredShelves(failing);

    await shelves.refresh(VIDEO);
    const read = await shelves.read({ video: true, music: false }, VIDEO);

    expect(read.shelves[0]?.titles[0]?.title).toBe("Arrival");
    expect(read.studios).toEqual([]);
  });
});
