import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { aMediaRequest } from "@ValenceClient/testing/aMediaRequest";
import { RequestFailed } from "@ValenceClient/query/RequestFailed";
import { renderInAnAddress } from "@ValenceScreens/testing/renderInAnAddress";
import { AskForMediaDialog } from "@ValenceScreens/components/AdminArea/components/AskForMediaDialog/AskForMediaDialog";
import type * as Admin from "@ValenceClient/admin/fetchAdmin";
import type * as Requests from "@ValenceClient/requests/fetchMediaRequests";
import type * as Askable from "@ValenceClient/requests/fetchAskable";
import type { Release } from "@ValenceContracts/schemas/Indexer";

const searchCatalogue = vi.fn<typeof Admin.searchCatalogue>();
const askForMedia = vi.fn<typeof Requests.askForMedia>();
const fetchSeriesSeasons = vi.fn<typeof Requests.fetchSeriesSeasons>();
const findReleasesFor = vi.fn<typeof Requests.findReleasesFor>();
const searchMusicCatalogue = vi.fn<typeof Requests.searchMusicCatalogue>();
const searchAskable = vi.fn<typeof Askable.searchAskable>();

vi.mock("@ValenceClient/requests/fetchAskable", async (actual) => ({
  ...(await actual<object>()),
  searchAskable: (...given: Parameters<typeof Askable.searchAskable>) => searchAskable(...given),
}));

vi.mock("@ValenceClient/admin/fetchAdmin", async (actual) => ({
  ...(await actual<object>()),
  searchCatalogue: (...given: Parameters<typeof Admin.searchCatalogue>) =>
    searchCatalogue(...given),
}));

vi.mock("@ValenceClient/requests/fetchProfiles", () => ({
  fetchProfiles: () =>
    Promise.resolve([
      { id: "6ba7b810-9dad-11d1-80b4-00c04fd430c8", name: "UHD", kind: "video" },
      { id: "7c9e6679-7425-40de-944b-e07fc1f90ae7", name: "Lossless", kind: "music" },
    ]),
}));

vi.mock("@ValenceClient/requests/fetchMediaRequests", () => ({
  askForMedia: (...given: Parameters<typeof Requests.askForMedia>) => askForMedia(...given),
  fetchSeriesSeasons: (tmdbId: number) => fetchSeriesSeasons(tmdbId),
  findReleasesFor: (...given: Parameters<typeof Requests.findReleasesFor>) =>
    findReleasesFor(...given),
  searchMusicCatalogue: (...given: Parameters<typeof Requests.searchMusicCatalogue>) =>
    searchMusicCatalogue(...given),
}));

const RELEASE: Release = {
  id: "dune-web",
  title: "Dune.2021.1080p.WEB-DL.x264-GRP",
  indexerId: "0f8fad5b-d9cb-469f-a165-70867728950e",
  indexerName: "Jackett",
  protocol: "torrent",
  sizeBytes: null,
  seeders: 12,
  leechers: 3,
  grabs: null,
  publishedAt: null,
  categories: [],
  downloadUrl: null,
  magnetUrl: "magnet:?xt=urn:btih:abc",
  infoUrl: null,
  infoHash: null,
  downloadFactor: null,
  uploadFactor: null,
  minimumRatio: null,
  minimumSeedSeconds: null,
};

const MADE = aMediaRequest({ state: "awaitingApproval", approval: "awaiting" });

beforeEach(() => {
  searchCatalogue.mockReset().mockImplementation((_query, kind) =>
    Promise.resolve([
      {
        externalId: kind === "movie" ? "438631" : "95396",
        kind,
        title: kind === "movie" ? "Dune" : "Severance",
        year: kind === "movie" ? 2021 : 2022,
        overview: null,
        posterUrl: null,
      },
    ]),
  );
  askForMedia.mockReset().mockResolvedValue({ value: MADE, refusal: null });
  searchMusicCatalogue.mockReset().mockImplementation((_query, kind) =>
    Promise.resolve([
      kind === "artist"
        ? {
            kind,
            musicBrainzId: "83d91898-7763-47d7-b03b-b92132375c47",
            title: "Pink Floyd",
            artist: null,
            disambiguation: "UK rock band",
            type: null,
            year: 1965,
            coverUrl: null,
          }
        : {
            kind,
            musicBrainzId: "f5093c06-23e3-404f-aeaa-40f72885ee3a",
            title: "The Dark Side of the Moon",
            artist: "Pink Floyd",
            disambiguation: null,
            type: "album",
            year: 1973,
            coverUrl: null,
          },
    ]),
  );
  searchAskable.mockReset().mockResolvedValue([
    {
      kind: "book",
      id: "asin:B08G9PRS1K",
      title: "Project Hail Mary",
      subtitle: "Andy Weir",
      year: 2021,
      overview: null,
      posterUrl: null,
      standing: { status: "askable", mediaId: null, requestId: null, requestState: null },
    },
  ]);
  findReleasesFor.mockReset().mockResolvedValue({
    value: { releases: [RELEASE], indexers: [], judgements: [], pickedId: null },
    refusal: null,
  });
  fetchSeriesSeasons.mockReset().mockResolvedValue([
    { season: 0, episodeCount: 2, firstAired: null, standing: "askable" },
    { season: 1, episodeCount: 9, firstAired: "2022-02-18", standing: "askable" },
    { season: 2, episodeCount: 10, firstAired: "2025-01-17", standing: "askable" },
  ]);
});

/**
 * Opens the dialog.
 */
const open = () => {
  const handlers = { onClose: vi.fn(), onAsked: vi.fn() };

  renderInAnAddress(<AskForMediaDialog isOpen {...handlers} />);

  return handlers;
};

/**
 * Chooses what kind of thing is being looked for, from the menu at the end of the search field.
 *
 * @param user - Who is pressing.
 * @param kind - The kind, as the menu names it.
 */
const pickKind = async (user: ReturnType<typeof userEvent.setup>, kind: string) => {
  await user.click(screen.getByRole("combobox", { name: "Type" }));
  await user.click(await screen.findByRole("option", { name: kind }));
};

describe("AskForMediaDialog", () => {
  it("searches the indexers instead, for something no catalogue knows", async () => {
    open();

    const user = userEvent.setup({ delay: null });

    await user.click(await screen.findByRole("button", { name: "Search the indexers" }));

    expect(await screen.findByRole("button", { name: "Back" })).toBeInTheDocument();
    expect(screen.getAllByRole("dialog")).toHaveLength(1);

    await user.click(screen.getByRole("button", { name: "Back" }));

    expect(await screen.findByRole("button", { name: "Search the indexers" })).toBeInTheDocument();
  });

  it("finds a film in the catalogue and asks for it in the quality chosen", async () => {
    const user = userEvent.setup({ delay: null });
    const { onAsked, onClose } = open();

    await user.type(screen.getByRole("searchbox", { name: "Search for a film" }), "Dune");
    await user.click(screen.getByRole("button", { name: "Search" }));
    await user.click(await screen.findByRole("button", { name: /Dune \(2021\)/ }));
    await user.click(screen.getByRole("combobox", { name: "Quality" }));

    expect(screen.queryByRole("option", { name: "Lossless" })).not.toBeInTheDocument();

    await user.click(await screen.findByRole("option", { name: "UHD" }));
    await user.click(screen.getByRole("button", { name: "Request" }));

    await waitFor(() => {
      expect(onAsked).toHaveBeenCalledWith(MADE);
    });
    expect(searchCatalogue).toHaveBeenCalledWith("Dune", "movie");
    expect(askForMedia).toHaveBeenCalledWith({
      kind: "film",
      tmdbId: 438631,
      profileId: "6ba7b810-9dad-11d1-80b4-00c04fd430c8",
      isPickedByHand: false,
    });
    expect(onClose).toHaveBeenCalled();
  });

  it("watches an artist found in MusicBrainz for the kinds of release ticked, at the music quality", async () => {
    const user = userEvent.setup({ delay: null });
    const { onAsked } = open();

    await pickKind(user, "Artists");
    await user.type(screen.getByRole("searchbox", { name: "Search for an artist" }), "Pink Floyd");
    await user.click(screen.getByRole("button", { name: "Search" }));
    await user.click(await screen.findByRole("button", { name: /Pink Floyd/ }));

    expect(screen.getByText("1965 · UK rock band")).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Releases" })).toHaveTextContent("Albums");

    await user.click(screen.getByRole("combobox", { name: "Releases" }));
    await userEvent
      .setup({ pointerEventsCheck: 0 })
      .click(await screen.findByRole("option", { name: "Live" }));
    await user.keyboard("{Escape}");

    expect(screen.queryByRole("combobox", { name: "Quality" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Request" }));

    await waitFor(() => {
      expect(onAsked).toHaveBeenCalledWith(MADE);
    });
    expect(searchMusicCatalogue).toHaveBeenCalledWith("Pink Floyd", "artist");
    expect(askForMedia).toHaveBeenCalledWith({
      kind: "artist",
      musicBrainzId: "83d91898-7763-47d7-b03b-b92132375c47",
      isPickedByHand: false,
      releaseTypes: ["album", "mixtape", "ep", "live"],
    });
  });

  it("asks for one album, with no kinds of release to choose", async () => {
    const user = userEvent.setup({ delay: null });

    open();

    await pickKind(user, "Albums");
    await user.type(screen.getByRole("searchbox", { name: "Search for an album" }), "dark side");
    await user.click(screen.getByRole("button", { name: "Search" }));
    await user.click(await screen.findByRole("button", { name: /The Dark Side of the Moon/ }));

    expect(screen.queryByRole("list", { name: "Release types" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Request" }));

    await waitFor(() => {
      expect(askForMedia).toHaveBeenCalledWith({
        kind: "album",
        musicBrainzId: "f5093c06-23e3-404f-aeaa-40f72885ee3a",
        isPickedByHand: false,
      });
    });
  });

  it("finds an audiobook on Audible and asks for it by its Audible id", async () => {
    const user = userEvent.setup({ delay: null });
    const { onAsked } = open();

    await pickKind(user, "Audiobooks");
    await user.type(
      screen.getByRole("searchbox", {
        name: "Search for an audiobook by title, author or narrator",
      }),
      "hail mary",
    );
    await user.click(screen.getByRole("button", { name: "Search" }));
    await user.click(await screen.findByRole("button", { name: /Project Hail Mary/ }));

    expect(screen.queryByRole("combobox", { name: "Quality" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Request" }));

    await waitFor(() => {
      expect(onAsked).toHaveBeenCalledWith(MADE);
    });
    expect(searchAskable).toHaveBeenCalledWith("hail mary", "book");
    expect(askForMedia).toHaveBeenCalledWith({
      kind: "book",
      asin: "B08G9PRS1K",
      bookFormats: ["audiobook"],
      isPickedByHand: false,
    });
  });

  it("finds releases of an audiobook to pick from by hand", async () => {
    const user = userEvent.setup({ delay: null });

    open();

    await pickKind(user, "Audiobooks");
    await user.type(
      screen.getByRole("searchbox", {
        name: "Search for an audiobook by title, author or narrator",
      }),
      "hail mary",
    );
    await user.click(screen.getByRole("button", { name: "Search" }));
    await user.click(await screen.findByRole("button", { name: /Project Hail Mary/ }));
    await user.click(screen.getByRole("button", { name: "Choose manually" }));
    await user.click(screen.getByRole("button", { name: "Find releases" }));

    expect(await screen.findByText(RELEASE.title)).toBeInTheDocument();
    expect(findReleasesFor).toHaveBeenCalledWith({
      kind: "book",
      asin: "B08G9PRS1K",
      bookFormats: ["audiobook"],
      isPickedByHand: true,
    });

    await user.click(await screen.findByRole("button", { name: "Download" }));

    await waitFor(() => {
      expect(askForMedia).toHaveBeenCalledWith(
        expect.objectContaining({ kind: "book", asin: "B08G9PRS1K", release: RELEASE }),
      );
    });
  });

  it("says why no audiobook could be searched for", async () => {
    const user = userEvent.setup({ delay: null });

    searchAskable.mockRejectedValue(new Error("offline"));
    open();

    await pickKind(user, "Audiobooks");
    await user.type(
      screen.getByRole("searchbox", {
        name: "Search for an audiobook by title, author or narrator",
      }),
      "hail mary",
    );
    await user.click(screen.getByRole("button", { name: "Search" }));

    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(askForMedia).not.toHaveBeenCalled();
  });

  it("asks for every season once each regular one is ticked, leaving Specials out", async () => {
    const user = userEvent.setup({ delay: null });

    open();

    await pickKind(user, "Series");
    await user.type(screen.getByRole("searchbox", { name: "Search for a series" }), "Severance");
    await user.click(screen.getByRole("button", { name: "Search" }));
    await user.click(await screen.findByRole("button", { name: /Severance \(2022\)/ }));
    await user.click(await screen.findByRole("switch", { name: "Every season" }));

    expect(screen.getByRole("button", { name: "Request" })).toBeDisabled();
    expect(screen.getByRole("switch", { name: "Specials" })).not.toBeChecked();

    await user.click(screen.getByRole("switch", { name: "Season 1" }));
    await user.click(screen.getByRole("switch", { name: "Season 2" }));

    await user.click(screen.getByRole("button", { name: "Request" }));

    await waitFor(() => {
      expect(askForMedia).toHaveBeenCalledWith({
        kind: "series",
        tmdbId: 95396,
        isPickedByHand: false,
        seasons: null,
        followsNewSeasons: true,
      });
    });
    expect(fetchSeriesSeasons).toHaveBeenCalledWith(95396);
  });

  it("finds releases before asking, and asks only once one is picked", async () => {
    const user = userEvent.setup({ delay: null });
    const { onAsked } = open();

    await user.type(screen.getByRole("searchbox", { name: "Search for a film" }), "Dune");
    await user.click(screen.getByRole("button", { name: "Search" }));
    await user.click(await screen.findByRole("button", { name: /Dune \(2021\)/ }));
    await user.click(screen.getByRole("button", { name: "Choose manually" }));
    await user.click(screen.getByRole("button", { name: "Find releases" }));

    expect(await screen.findByText(RELEASE.title)).toBeInTheDocument();
    expect(findReleasesFor).toHaveBeenCalledWith(
      expect.objectContaining({ tmdbId: 438631, isPickedByHand: true }),
    );
    expect(askForMedia).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Back" }));
    await user.click(screen.getByRole("button", { name: "Find releases" }));
    await user.click(await screen.findByRole("button", { name: "Download" }));

    await waitFor(() => {
      expect(askForMedia).toHaveBeenCalledWith(
        expect.objectContaining({ isPickedByHand: true, release: RELEASE }),
      );
    });
    expect(onAsked).toHaveBeenCalled();
  });

  it("says why releases could not be found, making nothing", async () => {
    const user = userEvent.setup({ delay: null });

    findReleasesFor.mockResolvedValue({
      value: null,
      refusal: { message: "Requests are turned off." },
    });
    open();

    await user.type(screen.getByRole("searchbox", { name: "Search for a film" }), "Dune");
    await user.click(screen.getByRole("button", { name: "Search" }));
    await user.click(await screen.findByRole("button", { name: /Dune \(2021\)/ }));
    await user.click(screen.getByRole("button", { name: "Choose manually" }));
    await user.click(screen.getByRole("button", { name: "Find releases" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Requests are turned off.");
    expect(askForMedia).not.toHaveBeenCalled();
  });

  it("says why it could not be asked for, and lets another be chosen", async () => {
    const user = userEvent.setup({ delay: null });

    askForMedia.mockResolvedValue({
      value: null,
      refusal: { message: "There’s no films library to put it in." },
    });
    open();

    await user.type(screen.getByRole("searchbox", { name: "Search for a film" }), "Dune");
    await user.click(screen.getByRole("button", { name: "Search" }));
    await user.click(await screen.findByRole("button", { name: /Dune \(2021\)/ }));
    await user.click(screen.getByRole("button", { name: "Request" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "There’s no films library to put it in.",
    );

    await user.click(screen.getByRole("button", { name: "Choose another" }));

    expect(screen.getByRole("searchbox", { name: "Search for a film" })).toBeInTheDocument();
  });

  it("says when the catalogue has nothing under a name", async () => {
    const user = userEvent.setup({ delay: null });

    searchCatalogue.mockResolvedValue([]);
    open();

    await user.type(screen.getByRole("searchbox", { name: "Search for a film" }), "Nothing");
    await user.click(screen.getByRole("button", { name: "Search" }));

    expect(await screen.findByText("No results for that name.")).toBeInTheDocument();
  });

  it("says why the catalogue could not be searched", async () => {
    const user = userEvent.setup({ delay: null });

    searchCatalogue.mockResolvedValue({
      problem: "TMDB is limiting how often Valence can ask. Try again in a minute.",
    });
    open();

    await user.type(screen.getByRole("searchbox", { name: "Search for a film" }), "Dune");
    await user.click(screen.getByRole("button", { name: "Search" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "TMDB is limiting how often Valence can ask. Try again in a minute.",
    );
    expect(screen.queryByText("No results for that name.")).not.toBeInTheDocument();
  });

  it("says why MusicBrainz could not be searched, rather than that it knows nothing", async () => {
    const user = userEvent.setup({ delay: null });

    searchMusicCatalogue.mockRejectedValue(
      new RequestFailed("/api/requests/catalogue/music", 503, false, "Couldn’t reach MusicBrainz."),
    );
    open();

    await pickKind(user, "Artists");
    await user.type(screen.getByRole("searchbox", { name: "Search for an artist" }), "Pink Floyd");
    await user.click(screen.getByRole("button", { name: "Search" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn’t reach MusicBrainz.");
  });
});
