import { act, render, userEvent, waitFor } from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { libraryQueries } from "@ValenceClient/query/libraryQueries";
import { linkingQueries } from "@ValenceClient/query/linkingQueries";
import { aLibrary } from "@ValenceClient/testing/aLibrary";
import { aLinkedServerFace } from "@ValenceClient/testing/aLinkedServerFace";
import { viewingQueries } from "@ValenceClient/query/viewingQueries";
import { setFavourite } from "@ValenceClient/library/fetchFavourites";
import { setRating } from "@ValenceClient/library/fetchRatings";
import { setHidden } from "@ValenceClient/library/fetchHidden";
import { markWatched } from "@ValenceClient/playback/markWatched";
import { Alert } from "react-native";
import { MediaDetailSchema, MediaSummarySchema } from "@ValenceContracts/schemas/Library";
import { useLikeThis } from "@ValenceClient/library/useLikeThis";
import { summariseDetail } from "@ValenceClient/library/summariseDetail";
import { FilmPage } from "@ValenceTv/screens/FilmPage/FilmPage";
import { profileQueries } from "@ValenceClient/query/profileQueries";
import { aViewerProfile } from "@ValenceClient/testing/aViewerProfile";
import type { WatchProgress } from "@ValenceContracts/schemas/WatchProgress";
import { layOutTheRoom } from "@ValenceTv/testing/layOutTheRoom";

jest.mock("@ValenceClient/library/useLikeThis", () => ({ useLikeThis: jest.fn() }));
jest.mock("@ValenceClient/library/fetchFavourites", () => ({
  ...jest.requireActual<object>("@ValenceClient/library/fetchFavourites"),
  setFavourite: jest.fn(() => Promise.resolve(true)),
}));

jest.mock("@ValenceClient/library/fetchRatings", () => ({
  ...jest.requireActual<object>("@ValenceClient/library/fetchRatings"),
  setRating: jest.fn(() => Promise.resolve(true)),
}));

jest.mock("@ValenceClient/library/fetchHidden", () => ({
  ...jest.requireActual<object>("@ValenceClient/library/fetchHidden"),
  setHidden: jest.fn(() => Promise.resolve(true)),
}));

jest.mock("@ValenceClient/playback/markWatched", () => ({
  markWatched: jest.fn().mockResolvedValue(undefined),
}));

const FILM = "00000000-0000-4000-8000-000000000001";

const VIEWER = "00000000-0000-4000-8000-0000000000ff";

const DIRECTORS = "00000000-0000-4000-8000-000000000002";

const TRAILER = "00000000-0000-4000-8000-000000000003";

const ARRIVAL = MediaDetailSchema.parse({
  id: FILM,
  libraryId: "00000000-0000-4000-8000-0000000000aa",
  title: "Arrival",
  year: 2016,
  container: "mkv",
  durationSeconds: 6960,
  videoCodec: "h264",
  videoRange: "SDR",
  width: 1920,
  height: 1080,
  bitrateKbps: 8000,
  audioStreams: [{ index: 1, codec: "aac", channels: 6, isAtmos: false }],
  subtitleStreams: [],
  addedAt: "2026-09-19T00:00:00.000Z",
  metadata: {
    overview: "A linguist is recruited to talk to visitors.",
    tagline: "Why are they here?",
    genres: ["Drama", "Science Fiction"],
    cast: [{ name: "Amy Adams", role: "Louise", imageUrl: null }],
    rating: 7.9,
    hasPoster: true,
    hasBackdrop: true,
    hasLogo: false,
  },
});

const HALFWAY: WatchProgress = {
  mediaId: FILM,
  positionSeconds: 3600,
  durationSeconds: 6960,
  isFinished: false,
  updatedAt: "2026-09-19T00:00:00.000Z",
};

const aCacheHolding = ({
  progress = [],
  kept = [],
  isFound = true,
  film = ARRIVAL,
}: {
  progress?: WatchProgress[];
  kept?: string[];
  isFound?: boolean;
  film?: typeof ARRIVAL;
}): QueryClient => {
  const cache = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime: Infinity } },
  });

  if (isFound) {
    cache.setQueryData(libraryQueries.detail(FILM).queryKey, film);
  }

  cache.setQueryData(viewingQueries.progress().queryKey, progress);
  cache.setQueryData(viewingQueries.favourites(VIEWER).queryKey, kept);
  cache.setQueryData(viewingQueries.ratings(VIEWER).queryKey, []);
  cache.setQueryData(viewingQueries.hidden(VIEWER).queryKey, []);

  return cache;
};

const CONTACT = MediaSummarySchema.parse({
  id: "00000000-0000-4000-8000-0000000000c1",
  libraryId: "00000000-0000-4000-8000-0000000000aa",
  title: "Contact",
  year: 1997,
  durationSeconds: 9000,
  width: 1920,
  height: 1080,
  videoCodec: "hevc",
  videoRange: "SDR",
  addedAt: "2026-09-23T00:00:00.000Z",
});

const drawFilm = (
  cache: QueryClient,
  onPlay = jest.fn(),
  onOpenPerson = jest.fn(),
  onOpen = jest.fn(),
) =>
  render(
    <QueryClientProvider client={cache}>
      <FilmPage
        mediaId={FILM}
        viewerId={VIEWER}
        onPlay={onPlay}
        onOpenPerson={onOpenPerson}
        onOpen={onOpen}
      />
    </QueryClientProvider>,
  );

beforeEach(() => {
  jest.mocked(useLikeThis).mockReset().mockReturnValue([]);
  jest.spyOn(global, "fetch").mockImplementation(() => new Promise(() => undefined));
  jest.mocked(setFavourite).mockClear();
  jest.mocked(setRating).mockClear();
  jest.mocked(setHidden).mockClear();
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe("FilmPage", () => {
  it("offers what is like the film beneath it, each opening its own page", async () => {
    jest.mocked(useLikeThis).mockReturnValue([CONTACT]);
    const onOpen = jest.fn();

    const drawn = await drawFilm(aCacheHolding({}), jest.fn(), jest.fn(), onOpen);

    expect(drawn.getByText("More like this")).toBeOnTheScreen();

    await userEvent.press(drawn.getByRole("button", { name: "Contact" }));

    expect(onOpen).toHaveBeenCalledWith(CONTACT);
    expect(useLikeThis).toHaveBeenCalledWith(FILM);
  });

  it("says so when the film cannot be found", async () => {
    jest.spyOn(global, "fetch").mockRejectedValue(new Error("offline"));

    const drawn = await drawFilm(aCacheHolding({ isFound: false }));

    expect(await drawn.findByText("Couldn’t find this film.")).toBeTruthy();
  });

  it("says everything about the film beside its picture", async () => {
    const drawn = await drawFilm(aCacheHolding({}));

    expect(drawn.getByText("Arrival")).toBeTruthy();
    expect(drawn.getByText(/2016/)).toBeTruthy();
    expect(drawn.getByText(/★ 7\.9/)).toBeTruthy();
    expect(drawn.getByText("Why are they here?")).toBeTruthy();
    expect(drawn.getByText("A linguist is recruited to talk to visitors.")).toBeTruthy();
    expect(drawn.getByText("Starring Amy Adams")).toBeTruthy();
    expect(drawn.getByText("Drama")).toBeTruthy();
    expect(drawn.getByText("Science Fiction")).toBeTruthy();
  });

  it("plays a film nobody has started from the beginning", async () => {
    const onPlay = jest.fn();
    const drawn = await drawFilm(aCacheHolding({}), onPlay);

    expect(drawn.queryByRole("button", { name: "Play from the beginning" })).toBeNull();

    await userEvent.press(drawn.getByRole("button", { name: "Play" }));

    expect(onPlay).toHaveBeenCalledWith(expect.objectContaining({ id: FILM, title: "Arrival" }), 0);
  });

  it("carries on from where this viewer left off, or starts again", async () => {
    const onPlay = jest.fn();
    const drawn = await drawFilm(aCacheHolding({ progress: [HALFWAY] }), onPlay);

    await userEvent.press(drawn.getByRole("button", { name: "Resume from 1:00:00" }));

    expect(onPlay).toHaveBeenLastCalledWith(expect.objectContaining({ id: FILM }), 3600);

    await userEvent.press(drawn.getByRole("button", { name: "Play from the beginning" }));

    expect(onPlay).toHaveBeenLastCalledWith(expect.objectContaining({ id: FILM }), 0);
  });

  it("adds the film to this viewer’s favourites", async () => {
    const drawn = await drawFilm(aCacheHolding({}));

    await userEvent.press(drawn.getByRole("button", { name: "Favourite" }));

    expect(setFavourite).toHaveBeenCalledWith(FILM, true);
  });

  it("takes a film already a favourite out of the favourites", async () => {
    const drawn = await drawFilm(aCacheHolding({ kept: [FILM] }));

    await userEvent.press(drawn.getByRole("button", { name: "Favourite" }));

    await waitFor(() => {
      expect(setFavourite).toHaveBeenCalledWith(FILM, false);
    });
  });

  it("marks a film watched that has not been", async () => {
    const drawn = await drawFilm(aCacheHolding({}));

    await userEvent.press(drawn.getByRole("button", { name: "Mark as watched" }));

    expect(markWatched).toHaveBeenLastCalledWith([expect.objectContaining({ id: FILM })], true);
  });

  it("takes back having watched a film that has been", async () => {
    const drawn = await drawFilm(
      aCacheHolding({ progress: [{ ...HALFWAY, positionSeconds: 6960, isFinished: true }] }),
    );

    await userEvent.press(drawn.getByRole("button", { name: "Mark as unwatched" }));

    expect(markWatched).toHaveBeenLastCalledWith([expect.objectContaining({ id: FILM })], false);
  });

  it("gives the film stars from the panel, and says how many afterwards", async () => {
    const drawn = await drawFilm(aCacheHolding({}));

    await userEvent.press(drawn.getByRole("button", { name: "Rate it" }));
    await layOutTheRoom(drawn);
    await userEvent.press(drawn.getByRole("button", { name: "4 stars" }));

    await waitFor(() => {
      expect(setRating).toHaveBeenCalledWith({ mediaId: FILM }, 4);
    });
    expect(drawn.queryByRole("button", { name: "5 stars" })).toBeNull();
    expect(await drawn.findByRole("button", { name: "Your rating, 4 stars" })).toBeTruthy();
  });

  it("hides the film only once somebody says so", async () => {
    jest.spyOn(Alert, "alert").mockImplementation(() => undefined);

    const drawn = await drawFilm(aCacheHolding({}));

    await userEvent.press(drawn.getByRole("button", { name: "Hide" }));

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(
        "Hide Arrival?",
        expect.any(String),
        expect.any(Array),
      );
    });
    expect(setHidden).not.toHaveBeenCalled();

    const buttons = jest.mocked(Alert.alert).mock.calls.at(-1)?.[2] ?? [];

    await act(() => {
      buttons.find((button) => button.text === "Hide it")?.onPress?.();
    });
    await waitFor(() => {
      expect(setHidden).toHaveBeenCalledWith({ kind: "item", subjectId: FILM }, true);
    });
  });

  it("offers no way to hide the film to a profile the owner keeps from changing its settings", async () => {
    const cache = aCacheHolding({});

    cache.setQueryData(
      profileQueries.watching().queryKey,
      aViewerProfile({ isKids: true, mayChangeSettings: false }),
    );

    const drawn = await drawFilm(cache);

    expect(drawn.getByRole("button", { name: "Play" })).toBeTruthy();
    expect(drawn.queryByRole("button", { name: "Hide" })).toBeNull();
  });

  it("plays the cut chosen from the panel, and the trailer kept beside it", async () => {
    const directors = {
      ...summariseDetail(ARRIVAL),
      id: DIRECTORS,
      versionLabel: "Director's Cut",
    };
    const trailer = { ...summariseDetail(ARRIVAL), id: TRAILER, extraKind: "trailer" as const };
    const onPlay = jest.fn();
    const drawn = await drawFilm(
      aCacheHolding({ film: { ...ARRIVAL, versions: [directors], extras: [trailer] } }),
      onPlay,
    );

    await userEvent.press(drawn.getByRole("button", { name: "Choose version, Original" }));
    await layOutTheRoom(drawn);
    await userEvent.press(drawn.getByRole("button", { name: "Director's Cut" }));
    await userEvent.press(drawn.getByRole("button", { name: "Play" }));

    expect(onPlay).toHaveBeenLastCalledWith(expect.objectContaining({ id: DIRECTORS }), 0);

    await userEvent.press(drawn.getByRole("button", { name: "Trailer" }));

    expect(onPlay).toHaveBeenLastCalledWith(expect.objectContaining({ id: TRAILER }), 0);
  });

  it("hides the film itself, whichever cut is chosen", async () => {
    jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
    const directors = {
      ...summariseDetail(ARRIVAL),
      id: DIRECTORS,
      versionLabel: "Director's Cut",
    };
    const drawn = await drawFilm(aCacheHolding({ film: { ...ARRIVAL, versions: [directors] } }));

    await userEvent.press(drawn.getByRole("button", { name: "Choose version, Original" }));
    await layOutTheRoom(drawn);
    await userEvent.press(drawn.getByRole("button", { name: "Director's Cut" }));
    await userEvent.press(drawn.getByRole("button", { name: "Hide" }));

    const buttons = jest.mocked(Alert.alert).mock.calls.at(-1)?.[2] ?? [];

    await act(() => {
      buttons.find((button) => button.text === "Hide it")?.onPress?.();
    });
    await waitFor(() => {
      expect(setHidden).toHaveBeenCalledWith({ kind: "item", subjectId: FILM }, true);
    });
  });

  it("offers no version choice or trailer where the library holds neither", async () => {
    const drawn = await drawFilm(aCacheHolding({}));

    expect(drawn.queryByRole("button", { name: /Choose version/ })).toBeNull();
    expect(drawn.queryByRole("button", { name: "Trailer" })).toBeNull();
  });

  it("opens the page of somebody in the cast", async () => {
    const onOpenPerson = jest.fn();
    const drawn = await drawFilm(
      aCacheHolding({
        film: {
          ...ARRIVAL,
          metadata: {
            ...ARRIVAL.metadata,
            cast: [{ personId: 9273, name: "Amy Adams", role: "Louise", imageUrl: null }],
          },
        },
      }),
      jest.fn(),
      onOpenPerson,
    );

    await userEvent.press(drawn.getByRole("button", { name: "Amy Adams, Louise" }));

    expect(onOpenPerson).toHaveBeenCalledWith(9273);
  });

  it("says which linked server a film comes from, and that it cannot be reached", async () => {
    const cache = aCacheHolding({});

    cache.setQueryData(libraryQueries.all().queryKey, [
      aLibrary({ id: ARRIVAL.libraryId, linkedServerId: aLinkedServerFace().id }),
    ]);
    cache.setQueryData(linkingQueries.faces().queryKey, [
      aLinkedServerFace({ isReachable: false }),
    ]);

    const drawn = await drawFilm(cache);

    expect(drawn.getByText(/Films can’t be reached right now/u)).toBeTruthy();
  });
});
