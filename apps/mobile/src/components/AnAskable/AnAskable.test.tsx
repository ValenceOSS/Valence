import { Alert } from "react-native";
import { fireEvent, render, userEvent, waitFor } from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  askForMedia,
  joinMediaRequest,
  removeMediaRequest,
} from "@ValenceClient/requests/fetchMediaRequests";
import { fetchSession } from "@ValenceClient/session/auth";
import { aCatalogueTitleDetail } from "@ValenceClient/testing/aCatalogueTitleDetail";
import { aMediaRequest } from "@ValenceClient/testing/aMediaRequest";
import { aRequestItem } from "@ValenceClient/testing/aRequestItem";
import { askLinkedServer } from "@ValenceClient/linking/askLinkedServer";
import { aLinkedServerFace } from "@ValenceClient/testing/aLinkedServerFace";
import type { LinkedServerFace } from "@ValenceContracts/schemas/LinkSharing";
import { useMayStream } from "@ValenceClient/streams/useMayStream";
import { useMayRequestSongs } from "@ValenceClient/requests/useMayRequestSongs";
import { playStream } from "@ValenceClient/streams/playStream";
import { fetchStreamOffers } from "@ValenceClient/streams/fetchStreamOffers";
import { aStreamOffer } from "@ValenceClient/testing/aStreamOffer";
import { AnAskable } from "@ValenceMobile/components/AnAskable/AnAskable";
import { musicQueries } from "@ValenceClient/query/musicQueries";
import { requestsQueries } from "@ValenceClient/query/requestsQueries";
import type { ReactNode } from "react";
import type {
  CatalogueStanding,
  CatalogueTitleDetail,
} from "@ValenceContracts/schemas/CatalogueTitle";
import type { MediaRequest } from "@ValenceContracts/schemas/MediaRequest";
import type { ProfilesOnOffer } from "@ValenceContracts/schemas/QualityProfile";
import { theAddressOf } from "@ValenceMobile/testing/theAddressOf";
import { pickFromAMenu } from "@ValenceMobile/testing/pickFromAMenu";

jest.mock("@ValenceClient/requests/fetchMediaRequests", () => ({
  ...jest.requireActual<object>("@ValenceClient/requests/fetchMediaRequests"),
  askForMedia: jest.fn(),
  joinMediaRequest: jest.fn(),
  removeMediaRequest: jest.fn(),
}));

jest.mock("@ValenceClient/streams/useMayStream", () => ({ useMayStream: jest.fn(() => false) }));

jest.mock("@ValenceClient/requests/useMayRequestSongs", () => ({
  useMayRequestSongs: jest.fn(() => false),
}));

jest.mock("@ValenceClient/streams/playStream", () => ({ playStream: jest.fn() }));

jest.mock("@ValenceClient/streams/fetchStreamOffers", () => ({ fetchStreamOffers: jest.fn() }));

jest.mock("@ValenceClient/linking/askLinkedServer", () => ({
  askLinkedServer: jest.fn(),
}));

jest.mock("@ValenceClient/profiles/fetchProfileList", () => ({
  fetchProfileList: () => Promise.resolve({ profiles: [], chosenProfileId: null }),
}));

jest.mock("@ValenceClient/session/auth", () => ({
  ...jest.requireActual<object>("@ValenceClient/session/auth"),
  fetchSession: jest.fn(),
}));

const REQUEST_ID = "6ba7b810-9dad-11d1-80b4-00c04fd430c8";

const QUALITY_ID = "3fa85f64-5717-4562-b3fc-2c963f66afa6";

const around = (children: ReactNode) => (
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    {children}
  </QueryClientProvider>
);

/**
 * Dune as its page reads it, standing wherever the test says.
 */
const theDetail = (standing: CatalogueStanding): CatalogueTitleDetail =>
  aCatalogueTitleDetail({ standing });

/**
 * Answers every question the page asks.
 */
const answering = ({
  standing = { status: "askable", mediaId: null, requestId: null, requestState: null },
  requests = [],
  offered = { choices: [], forcedId: null },
  faces = [],
  kinds = ["film", "series", "artist", "album", "book"],
  detail = theDetail(standing),
}: {
  standing?: CatalogueStanding;
  requests?: MediaRequest[];
  offered?: ProfilesOnOffer;
  faces?: LinkedServerFace[];
  kinds?: string[];
  detail?: CatalogueTitleDetail;
}) => {
  globalThis.fetch = jest.fn((input: RequestInfo | URL) =>
    Promise.resolve(
      theAddressOf(input).includes("/catalogue/title/")
        ? Response.json(detail)
        : theAddressOf(input).includes("/api/requests/profiles")
          ? Response.json(offered)
          : theAddressOf(input).endsWith("/api/requests/media?songs=true")
            ? Response.json(requests)
            : theAddressOf(input).endsWith("/api/requests/availability")
              ? Response.json({ isEnabled: true, kinds })
              : theAddressOf(input).endsWith("/seasons")
                ? Response.json([
                    { season: 1, episodeCount: 9, firstAired: "2022-02-18", standing: "requested" },
                    { season: 2, episodeCount: 10, firstAired: "2025-01-17", standing: "askable" },
                  ])
                : theAddressOf(input).endsWith("/api/linked-servers/faces")
                  ? Response.json({ servers: faces })
                  : Response.json([]),
    ),
  );
};

const drawIt = async (onOpen = jest.fn()) =>
  render(around(<AnAskable kind="film" id="438631" onOpen={onOpen} onBack={jest.fn()} />));

beforeEach(() => {
  jest.mocked(useMayStream).mockReset().mockReturnValue(false);
  jest.mocked(useMayRequestSongs).mockReset().mockReturnValue(false);
  jest
    .mocked(fetchStreamOffers)
    .mockReset()
    .mockResolvedValue({ offers: [aStreamOffer({ id: "best" })], problems: [] });
  jest.mocked(playStream).mockReset().mockResolvedValue({ kind: "ready", mediaId: "streamed-1" });
  jest.mocked(askForMedia).mockReset().mockResolvedValue({ value: null, refusal: null });
  jest.mocked(removeMediaRequest).mockReset().mockResolvedValue(null);
  jest.mocked(joinMediaRequest).mockReset().mockResolvedValue({ value: null, refusal: null });
  jest
    .mocked(askLinkedServer)
    .mockReset()
    .mockResolvedValue({ value: { title: "Dune", isNew: true }, refusal: null });
  jest.mocked(fetchSession).mockReset().mockResolvedValue({
    id: "someone",
    name: "Sam",
    email: "sam@valence.local",
    emailVerified: true,
  });
});

describe("AnAskable", () => {
  it("opens the page of somebody in its cast, by their TMDB id", async () => {
    const onLookAtPerson = jest.fn();

    answering({
      detail: aCatalogueTitleDetail({
        cast: [{ personId: 1190668, name: "Timothée Chalamet", role: "Paul", photoUrl: null }],
      }),
    });

    const drawn = await render(
      around(
        <AnAskable
          kind="film"
          id="438631"
          onOpen={jest.fn()}
          onLookAtPerson={onLookAtPerson}
          onBack={jest.fn()}
        />,
      ),
    );

    await userEvent.press(await drawn.findByRole("button", { name: "Timothée Chalamet" }));

    expect(onLookAtPerson).toHaveBeenCalledWith(1190668);
  });

  it("draws an album chosen from a discography at once, while the rest of it is read", async () => {
    const cache = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const albumId = "8a103b36-a632-425f-8980-da934b0c1eb3";

    cache.setQueryData(musicQueries.discography("an-artist").queryKey, {
      musicBrainzId: "09cd958e-754b-414d-b8da-e2376135dcd0",
      releases: [
        {
          id: albumId,
          title: "An Album",
          type: "album",
          year: 2017,
          coverUrl: null,
          albumId: null,
        },
      ],
    });
    globalThis.fetch = jest.fn(() => new Promise<Response>(() => {}));

    const drawn = await render(
      <QueryClientProvider client={cache}>
        <AnAskable kind="album" id={albumId} onOpen={jest.fn()} onBack={jest.fn()} />
      </QueryClientProvider>,
    );

    expect(await drawn.findByText("An Album")).toBeTruthy();
  });

  it("offers each song of an album still to be asked for on its own, where songs may be", async () => {
    jest.mocked(useMayRequestSongs).mockReturnValue(true);
    answering({
      detail: aCatalogueTitleDetail({
        kind: "album",
        title: "An Album",
        subtitle: "A Band",
        tracks: [{ disc: 1, number: 1, title: "A Song", seconds: 200 }],
      }),
    });

    const drawn = await render(
      around(<AnAskable kind="album" id="an-album" onOpen={jest.fn()} onBack={jest.fn()} />),
    );

    expect(await drawn.findByRole("button", { name: "Request A Song" })).toBeTruthy();
  });

  it("offers no song of an album already requested on its own", async () => {
    jest.mocked(useMayRequestSongs).mockReturnValue(true);
    answering({
      detail: aCatalogueTitleDetail({
        kind: "album",
        title: "An Album",
        subtitle: "A Band",
        tracks: [{ disc: 1, number: 1, title: "A Song", seconds: 200 }],
        standing: {
          status: "requested",
          mediaId: null,
          requestId: REQUEST_ID,
          requestState: "downloading",
        },
      }),
    });

    const drawn = await render(
      around(<AnAskable kind="album" id="an-album" onOpen={jest.fn()} onBack={jest.fn()} />),
    );

    expect(await drawn.findByText("A Song")).toBeTruthy();
    expect(drawn.queryByRole("button", { name: "Request A Song" })).toBeNull();
  });

  it("draws a film from a search while it is read as it always has, not as an album", async () => {
    const cache = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    cache.setQueryData(requestsQueries.askableSearch("dune", "film").queryKey, [
      {
        kind: "film",
        id: "438631",
        title: "Dune",
        subtitle: null,
        year: 2021,
        overview: null,
        posterUrl: "/poster.jpg",
        standing: { status: "askable", mediaId: null, requestId: null, requestState: null },
      },
    ]);
    globalThis.fetch = jest.fn(() => new Promise<Response>(() => {}));

    const drawn = await render(
      <QueryClientProvider client={cache}>
        <AnAskable kind="film" id="438631" onOpen={jest.fn()} onBack={jest.fn()} />
      </QueryClientProvider>,
    );

    expect(drawn.queryByText("Dune")).toBeNull();
  });

  it("says why a title could not be read, and asks again when told to", async () => {
    const asked = jest.fn((_input: RequestInfo | URL) =>
      Promise.resolve(
        Response.json(
          {
            error: "MusicBrainz is limiting how often Valence can ask. Try again in a minute.",
            code: "error.sources.sourceIsLimitingHowOften",
            values: { source: "MusicBrainz" },
          },
          { status: 503 },
        ),
      ),
    );

    globalThis.fetch = asked;

    const drawn = await drawIt();

    expect(await drawn.findByText(/MusicBrainz is limiting/)).toBeTruthy();

    const titleAsks = () =>
      asked.mock.calls.filter(([input]) => theAddressOf(input).includes("/catalogue/title/"))
        .length;
    const before = titleAsks();

    await userEvent.press(drawn.getByRole("button", { name: "Try again" }));

    await waitFor(() => {
      expect(titleAsks()).toBe(before + 1);
    });
  });

  it("says what it is", async () => {
    answering({});

    const drawn = await drawIt();

    expect(await drawn.findByText("2021 · 2 h 35 min")).toBeTruthy();
    expect(drawn.getByText("Science Fiction")).toBeTruthy();
  });

  it("asks for a film by its catalogue id", async () => {
    answering({});

    const drawn = await drawIt();

    await userEvent.press(await drawn.findByRole("button", { name: "Request" }));

    expect(askForMedia).toHaveBeenCalledWith({ kind: "film", tmdbId: 438631 });
  });

  it("asks in the quality chosen from the menu Request drops, where the server offers a choice", async () => {
    answering({
      offered: {
        choices: [
          { id: QUALITY_ID, name: "4K", kind: "video" },
          { id: "3fa85f64-5717-4562-b3fc-2c963f66afa7", name: "HD", kind: "video" },
        ],
        forcedId: null,
      },
    });

    const drawn = await drawIt();

    await waitFor(() => {
      expect(drawn.getByText("Request")).toBeTruthy();
    });
    expect(drawn.queryByRole("button", { name: "4K" })).toBeNull();

    await pickFromAMenu("4K");

    expect(askForMedia).toHaveBeenCalledWith({
      kind: "film",
      tmdbId: 438631,
      profileId: QUALITY_ID,
    });
  });

  it("says why the server would not take it", async () => {
    answering({});
    jest
      .mocked(askForMedia)
      .mockResolvedValue({ value: null, refusal: { message: "You have asked for enough." } });

    const drawn = await drawIt();

    await userEvent.press(await drawn.findByRole("button", { name: "Request" }));

    expect(await drawn.findByText("You have asked for enough.")).toBeTruthy();
  });

  it("opens it in the library at once, rather than asking about it", async () => {
    answering({
      standing: { status: "library", mediaId: "m-1", requestId: null, requestState: null },
    });

    const onOpen = jest.fn();
    const drawn = await drawIt(onOpen);

    await waitFor(() => {
      expect(onOpen).toHaveBeenCalledWith("film", "m-1");
    });
    expect(drawn.queryByRole("button", { name: "Open" })).toBeNull();
    expect(drawn.queryByRole("button", { name: "Request" })).toBeNull();
  });

  it("offers the seasons of a programme the library holds some of, where more is asked for", async () => {
    const standing: CatalogueStanding = {
      status: "library",
      mediaId: "m-1",
      requestId: null,
      requestState: null,
    };

    answering({
      standing,
      detail: aCatalogueTitleDetail({ standing, kind: "series", id: "438631" }),
    });

    const onOpen = jest.fn();
    const drawn = await render(
      around(<AnAskable kind="series" id="438631" isMore onOpen={onOpen} onBack={jest.fn()} />),
    );

    await userEvent.press(await drawn.findByRole("button", { name: "Request" }));

    expect(onOpen).not.toHaveBeenCalled();
    expect(askForMedia).toHaveBeenCalledWith(
      expect.objectContaining({ kind: "series", tmdbId: 438631 }),
    );
  });

  it("asks for the one season it was opened for, of a programme the library holds some of", async () => {
    const standing: CatalogueStanding = {
      status: "library",
      mediaId: "m-1",
      requestId: null,
      requestState: null,
    };

    answering({
      standing,
      detail: aCatalogueTitleDetail({ standing, kind: "series", id: "438631" }),
    });

    const drawn = await render(
      around(
        <AnAskable
          kind="series"
          id="438631"
          isMore
          season={2}
          onOpen={jest.fn()}
          onBack={jest.fn()}
        />,
      ),
    );

    await userEvent.press(await drawn.findByRole("button", { name: "Request" }));

    expect(askForMedia).toHaveBeenCalledWith(
      expect.objectContaining({ kind: "series", tmdbId: 438631, seasons: [2] }),
    );
  });

  it("names who asked for somebody else’s request, and wants it too", async () => {
    answering({
      standing: {
        status: "requested",
        mediaId: null,
        requestId: REQUEST_ID,
        requestState: "wanted",
        askedBy: [{ id: "priya", name: "Priya" }],
      },
    });

    const drawn = await drawIt();

    expect(await drawn.findByText("Requested by Priya")).toBeTruthy();

    await userEvent.press(drawn.getByRole("button", { name: "I want this too" }));

    expect(joinMediaRequest).toHaveBeenCalledWith(REQUEST_ID);
  });

  it("says so where wanting it too fails, and lets it be tried again", async () => {
    jest.mocked(joinMediaRequest).mockRejectedValue(new Error("not a request"));
    answering({
      standing: {
        status: "requested",
        mediaId: null,
        requestId: REQUEST_ID,
        requestState: "wanted",
        askedBy: [{ id: "priya", name: "Priya" }],
      },
    });

    const drawn = await drawIt();

    await userEvent.press(await drawn.findByRole("button", { name: "I want this too" }));

    expect(await drawn.findByText("Couldn’t request that.")).toBeTruthy();
    expect(drawn.getByRole("button", { name: "I want this too" })).toBeEnabled();
  });

  it("says who else wants your own request, and that cancelling leaves it for them", async () => {
    const alert = jest.spyOn(Alert, "alert");

    answering({
      standing: {
        status: "requested",
        mediaId: null,
        requestId: REQUEST_ID,
        requestState: "wanted",
        askedBy: [
          { id: "priya", name: "Priya" },
          { id: "someone", name: "Sam" },
        ],
      },
      requests: [
        aMediaRequest({
          id: REQUEST_ID,
          requestedBy: { id: "priya", name: "Priya" },
          alsoAskedBy: [{ id: "someone", name: "Sam" }],
        }),
      ],
    });

    const drawn = await drawIt();

    expect(await drawn.findByText("Priya wants it too")).toBeTruthy();
    expect(drawn.queryByRole("button", { name: "I want this too" })).toBeNull();

    await userEvent.press(await drawn.findByRole("button", { name: "Cancel request" }));

    expect(alert).toHaveBeenCalledWith(
      "Cancel this request?",
      "Priya still wants it, so it stays requested for them.",
      expect.anything(),
    );
  });

  it("lets somebody take back their own request, once they have said so", async () => {
    const alert = jest.spyOn(Alert, "alert");

    answering({
      standing: {
        status: "requested",
        mediaId: null,
        requestId: REQUEST_ID,
        requestState: "wanted",
      },
      requests: [aMediaRequest({ id: REQUEST_ID })],
    });

    const drawn = await drawIt();

    await userEvent.press(await drawn.findByRole("button", { name: "Cancel request" }));

    expect(removeMediaRequest).not.toHaveBeenCalled();

    const buttons = alert.mock.calls[0]?.[2] ?? [];

    buttons.find((button) => button.text === "Cancel request")?.onPress?.();

    expect(removeMediaRequest).toHaveBeenCalledWith(REQUEST_ID, true);
  });

  it("offers no request where no library takes films, and says so", async () => {
    answering({ kinds: ["series"] });

    const drawn = await drawIt();

    expect(await drawn.findByText(/No library on this server takes requests/)).toBeTruthy();
    expect(drawn.queryByRole("button", { name: "Request" })).toBeNull();
  });

  it("asks for every book of a series, where somebody wants them all", async () => {
    answering({
      detail: aCatalogueTitleDetail({
        kind: "book",
        id: "27448",
        title: "The First Book",
        series: { asin: "B0SERIES01", name: "The Long Road", position: "1" },
      }),
    });

    const drawn = await render(
      around(<AnAskable kind="book" id="27448" onOpen={jest.fn()} onBack={jest.fn()} />),
    );

    await fireEvent(
      await drawn.findByRole("switch", { name: "Every book in The Long Road" }),
      "valueChange",
      true,
    );
    await pickFromAMenu("Ebook");

    expect(askForMedia).toHaveBeenCalledWith({
      kind: "bookSeries",
      seriesAsin: "B0SERIES01",
      bookFormats: ["ebook"],
    });
  });

  it("asks for a book as an ebook and an audiobook, chosen from Request", async () => {
    answering({
      detail: aCatalogueTitleDetail({ kind: "book", id: "27448", title: "The First Book" }),
    });

    const drawn = await render(
      around(<AnAskable kind="book" id="27448" onOpen={jest.fn()} onBack={jest.fn()} />),
    );

    await waitFor(() => {
      expect(drawn.getByText("Request")).toBeTruthy();
    });
    expect(drawn.queryByRole("checkbox", { name: "Audiobook" })).toBeNull();

    await pickFromAMenu("Ebook and audiobook");

    expect(askForMedia).toHaveBeenCalledWith({
      kind: "book",
      openLibraryId: 27448,
      bookFormats: ["ebook", "audiobook"],
    });
  });

  it("adds seasons to a programme already asked for", async () => {
    answering({
      standing: {
        status: "requested",
        mediaId: null,
        requestId: REQUEST_ID,
        requestState: "wanted",
      },
      requests: [
        aMediaRequest({
          id: REQUEST_ID,
          kind: "series",
          tmdbId: 95396,
          seasons: [1],
          items: [aRequestItem({ season: 1, episode: 1 })],
        }),
      ],
    });

    const drawn = await render(
      around(<AnAskable kind="series" id="95396" onOpen={jest.fn()} onBack={jest.fn()} />),
    );

    await waitFor(async () => {
      expect(await drawn.findByRole("button", { name: "Season 1" })).toBeDisabled();
    });

    await fireEvent.press(drawn.getByRole("button", { name: "Season 2" }));
    await userEvent.press(drawn.getByRole("button", { name: "Add seasons" }));

    expect(askForMedia).toHaveBeenCalledWith({
      kind: "series",
      tmdbId: 95396,
      seasons: [2],
      followsNewSeasons: false,
    });
  });

  it("does not offer to take back somebody else’s request", async () => {
    answering({
      standing: {
        status: "requested",
        mediaId: null,
        requestId: REQUEST_ID,
        requestState: "wanted",
      },
      requests: [aMediaRequest({ id: REQUEST_ID, requestedBy: { id: "other", name: "Alex" } })],
    });

    const drawn = await drawIt();

    await drawn.findByText("Missing");

    expect(drawn.queryByRole("button", { name: "Cancel request" })).toBeNull();
  });

  it("offers to watch a title a linked server has, or to request it here anyway", async () => {
    answering({
      standing: {
        status: "linked",
        mediaId: "theirs",
        requestId: null,
        requestState: null,
        fromServer: "Films",
      },
    });
    const onOpen = jest.fn();

    const drawn = await drawIt(onOpen);

    await userEvent.press(await drawn.findByRole("button", { name: "Watch on Films" }));

    expect(onOpen).toHaveBeenCalledWith("film", "theirs");

    await userEvent.press(drawn.getByRole("button", { name: "Request here" }));

    expect(askForMedia).toHaveBeenCalledWith({ kind: "film", tmdbId: 438631 });
  });

  it("asks a linked server that takes requests, and only one that can be reached", async () => {
    answering({
      faces: [
        aLinkedServerFace({ takesRequests: true }),
        aLinkedServerFace({
          id: "00000000-0000-4000-8000-000000000002",
          name: "Away",
          takesRequests: true,
          isReachable: false,
        }),
      ],
    });

    const drawn = await drawIt();

    await userEvent.press(await drawn.findByRole("button", { name: "Ask Films" }));

    await waitFor(() => {
      expect(askLinkedServer).toHaveBeenCalledWith(aLinkedServerFace().id, {
        kind: "film",
        tmdbId: 438631,
      });
    });
    expect(drawn.queryByRole("button", { name: "Ask Away" })).toBeNull();
  });

  it("asks no linked server for a book, which only films and shows can be asked across", async () => {
    answering({
      faces: [aLinkedServerFace({ takesRequests: true })],
      detail: aCatalogueTitleDetail({ kind: "book", id: "27448", title: "The First Book" }),
    });

    const drawn = await render(
      around(<AnAskable kind="book" id="27448" onOpen={jest.fn()} onBack={jest.fn()} />),
    );

    await waitFor(() => {
      expect(drawn.getByText("Request")).toBeTruthy();
    });
    expect(drawn.queryByRole("button", { name: "Ask Films" })).toBeNull();
  });
});

describe("AnAskable, for a film a source plays", () => {
  it("plays the best stream for this phone, and hands its title on to be played", async () => {
    jest.mocked(useMayStream).mockReturnValue(true);
    answering({});

    const onPlay = jest.fn();
    const drawn = await render(
      around(
        <AnAskable kind="film" id="438631" onOpen={jest.fn()} onPlay={onPlay} onBack={jest.fn()} />,
      ),
    );

    expect(await drawn.findByRole("button", { name: "Sources" })).toBeTruthy();
    expect(drawn.getByRole("button", { name: "Request" })).toBeTruthy();

    await userEvent.press(drawn.getByRole("button", { name: "Play" }));

    await waitFor(() => {
      expect(onPlay).toHaveBeenCalledWith("streamed-1");
    });
    expect(playStream).toHaveBeenCalledWith("best");
  });

  it("offers no Play to somebody who may not play from sources", async () => {
    answering({});

    const drawn = await render(
      around(
        <AnAskable
          kind="film"
          id="438631"
          onOpen={jest.fn()}
          onPlay={jest.fn()}
          onBack={jest.fn()}
        />,
      ),
    );

    expect(await drawn.findByRole("button", { name: "Request" })).toBeTruthy();
    expect(drawn.queryByRole("button", { name: "Play" })).toBeNull();
  });
});
