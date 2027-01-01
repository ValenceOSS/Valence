import { z } from "zod";
import { createElement as mockCreateElement, createRef } from "react";
import { StyleSheet, Text as mockText, View } from "react-native";
import { act, fireEvent, render, userEvent, waitFor } from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { libraryQueries } from "@ValenceClient/query/libraryQueries";
import { viewingQueries } from "@ValenceClient/query/viewingQueries";
import { profileQueries } from "@ValenceClient/query/profileQueries";
import { useHomeRows } from "@ValenceClient/library/useHomeRows";
import { useKidsHomeRows } from "@ValenceClient/library/useKidsHomeRows";
import { useIsWatchingKids } from "@ValenceClient/profiles/useIsWatchingKids";
import { putOnTheTopShelf } from "@ValenceTv/platform/putOnTheTopShelf";
import { putOnWatchNext } from "@ValenceTv/platform/putOnWatchNext";
import { Home } from "@ValenceTv/screens/Home/Home";
import type { useFocusHints as mockUseFocusHints } from "@ValenceTv/components/Focusable/hooks/useFocusHints/useFocusHints";
import type { MediaSummary } from "@ValenceContracts/schemas/Library";
import type { WatchProgress } from "@ValenceContracts/schemas/WatchProgress";

const mockAskedUpTo = jest.fn<void, [View | null | undefined]>();

jest.mock("@ValenceTv/components/Focusable/hooks/useFocusHints/useFocusHints", () => {
  const actual = jest.requireActual<{ useFocusHints: typeof mockUseFocusHints }>(
    "@ValenceTv/components/Focusable/hooks/useFocusHints/useFocusHints",
  );

  return {
    useFocusHints: (...told: Parameters<typeof mockUseFocusHints>) => {
      mockAskedUpTo(told[2]?.up);

      return actual.useFocusHints(...told);
    },
  };
});

jest.mock("@ValenceClient/library/useHomeRows", () => ({ useHomeRows: jest.fn() }));

jest.mock("@ValenceClient/library/useKidsHomeRows", () => ({ useKidsHomeRows: jest.fn() }));

jest.mock("@ValenceClient/profiles/useIsWatchingKids", () => ({ useIsWatchingKids: jest.fn() }));

jest.mock("@ValenceTv/platform/putOnTheTopShelf", () => ({ putOnTheTopShelf: jest.fn() }));

jest.mock("@ValenceTv/platform/putOnWatchNext", () => ({ putOnWatchNext: jest.fn() }));

const WidthSchema = z.object({ width: z.number() });

const SourceSchema = z.array(z.object({ uri: z.string() }));

const mockAskToDismiss = jest.fn();

jest.mock("@ValenceNative/library/useAskToDismiss", () => ({
  useAskToDismiss: () => mockAskToDismiss,
}));

jest.mock("@ValenceTv/components/Hero/Hero", () => ({
  Hero: ({ items, onReached }: { items: readonly MediaSummary[]; onReached: () => void }) =>
    mockCreateElement(
      mockText,
      { onPress: onReached },
      `Featuring ${items.map((one) => one.title).join(", ")}`,
    ),
}));

const LIBRARY = "00000000-0000-4000-8000-0000000000aa";

const aMedia = (overrides: Partial<MediaSummary> = {}): MediaSummary => ({
  id: "00000000-0000-4000-8000-000000000001",
  libraryId: LIBRARY,
  title: "Arrival",
  year: 2016,
  durationSeconds: 6960,
  width: 1920,
  height: 1080,
  videoCodec: "h264",
  videoRange: "SDR",
  addedAt: "2026-09-19T00:00:00.000Z",
  hasPoster: true,
  hasBackdrop: true,
  hasLogo: false,
  seriesId: null,
  ...overrides,
});

const ARRIVAL = aMedia();

const DUNE = aMedia({ id: "00000000-0000-4000-8000-000000000002", title: "Dune" });

const HALFWAY: WatchProgress = {
  mediaId: ARRIVAL.id,
  positionSeconds: 3600,
  durationSeconds: 6960,
  isFinished: false,
  updatedAt: "2026-09-19T00:00:00.000Z",
};

const LAID_OUT = { nativeEvent: { layout: { x: 0, y: 0, width: 1920, height: 1080 } } };

type Rows = ReturnType<typeof useHomeRows>;

const someRows = (overrides: Partial<Rows> = {}): Rows => ({
  rails: [
    { id: "resume", title: "Continue Watching", items: [ARRIVAL] },
    { id: "recent", title: "Recently Added", items: [DUNE] },
  ],
  isReading: false,
  hasMore: false,
  isReadingMore: false,
  showMore: jest.fn(),
  ...overrides,
});

const aCache = (favourites: readonly string[] = []): QueryClient => {
  const cache = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime: Infinity } },
  });

  cache.setQueryData(
    libraryQueries.across([LIBRARY], { search: "", limit: 40, forHome: true }).queryKey,
    [DUNE],
  );
  cache.setQueryData(profileQueries.watching().queryKey, null);
  cache.setQueryData(viewingQueries.progress().queryKey, [HALFWAY]);
  cache.setQueryData(viewingQueries.favourites("viewer").queryKey, [...favourites]);
  cache.setQueryData(
    libraryQueries.across([LIBRARY], {
      ids: [...favourites],
      limit: favourites.length,
      forHome: true,
    }).queryKey,
    favourites.length === 0 ? [] : [DUNE],
  );

  return cache;
};

const drawHome = async (
  told: {
    onOpen?: (media: MediaSummary) => void;
    onPlay?: (media: MediaSummary, startSeconds: number) => void;
    isHeldBack?: boolean;
    favourites?: readonly string[];
    cache?: QueryClient;
    upTo?: View | null;
    onLeaveTheTop?: (hasLeft: boolean) => void;
  } = {},
) => {
  const drawn = await render(
    <QueryClientProvider client={told.cache ?? aCache(told.favourites)}>
      <Home
        viewerId="viewer"
        watchable={[LIBRARY]}
        onOpen={told.onOpen ?? jest.fn()}
        onPlay={told.onPlay ?? jest.fn()}
        isCovered={false}
        onFeature={jest.fn()}
        upTo={told.upTo ?? null}
        playRef={jest.fn()}
        onLeaveTheTop={told.onLeaveTheTop ?? jest.fn()}
        isHeldBack={told.isHeldBack ?? false}
      />
    </QueryClientProvider>,
  );

  if (drawn.root !== null) {
    await fireEvent(drawn.root, "layout", LAID_OUT);
  }

  return drawn;
};

beforeEach(() => {
  jest.spyOn(global, "fetch").mockImplementation(() => new Promise(() => undefined));
  jest.mocked(useHomeRows).mockReturnValue(someRows());
  jest.mocked(useKidsHomeRows).mockReturnValue(someRows({ rails: [] }));
  jest.mocked(useIsWatchingKids).mockReturnValue(false);
  jest.mocked(putOnTheTopShelf).mockClear();
  jest.mocked(putOnWatchNext).mockClear();
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe("Home", () => {
  it("draws nothing while somebody’s face is still flying in", async () => {
    const drawn = await drawHome({ isHeldBack: true });

    expect(drawn.queryByText("Continue Watching")).toBeNull();
    expect(drawn.queryByText(/Featuring/)).toBeNull();
  });

  it("waits to know whose profile is watching before drawing anything", async () => {
    const cache = aCache();

    cache.removeQueries({ queryKey: profileQueries.watching().queryKey });

    const drawn = await drawHome({ cache });

    expect(drawn.queryByText("Continue Watching")).toBeNull();
    expect(drawn.queryByText(/Featuring/)).toBeNull();
    expect(useHomeRows).toHaveBeenLastCalledWith(null, [LIBRARY], expect.anything(), false, true);
  });

  it("waits for the first shelves before drawing any", async () => {
    jest.mocked(useHomeRows).mockReturnValue(someRows({ rails: [], isReading: true }));

    const drawn = await drawHome();

    expect(drawn.queryByText("Nothing to watch yet")).toBeNull();
    expect(drawn.queryByText(/Featuring/)).toBeNull();
  });

  it("says so when there is nothing to watch", async () => {
    jest.mocked(useHomeRows).mockReturnValue(someRows({ rails: [] }));

    const drawn = await drawHome();

    expect(drawn.getByText("Nothing to watch yet")).toBeTruthy();
  });

  it("still shelves what this viewer kept where the other shelves came back empty", async () => {
    jest.mocked(useHomeRows).mockReturnValue(someRows({ rails: [] }));

    const drawn = await drawHome({ favourites: [DUNE.id] });

    expect(drawn.queryByText("Nothing to watch yet")).toBeNull();
    expect(await drawn.findByText("Favourites")).toBeTruthy();
  });

  it("features titles across the top above a shelf for each row", async () => {
    const drawn = await drawHome();

    expect(drawn.getByText("Featuring Dune")).toBeTruthy();
    expect(drawn.getByText("Continue Watching")).toBeTruthy();
    expect(drawn.getByText("Recently Added")).toBeTruthy();
  });

  it("carries on from where this viewer left off on the shelf of what they are part-way through", async () => {
    const onPlay = jest.fn();
    const onOpen = jest.fn();
    const drawn = await drawHome({ onPlay, onOpen });

    await userEvent.press(drawn.getByRole("button", { name: "Arrival" }));

    expect(onPlay).toHaveBeenCalledWith(ARRIVAL, 3600);
    expect(onOpen).not.toHaveBeenCalled();
  });

  it("asks to take a title off when select is held on the shelf of what they are part-way through", async () => {
    mockAskToDismiss.mockClear();
    const drawn = await drawHome();

    await userEvent.longPress(drawn.getByRole("button", { name: "Dune" }));

    expect(mockAskToDismiss).not.toHaveBeenCalled();

    await userEvent.longPress(drawn.getByRole("button", { name: "Arrival" }));

    expect(mockAskToDismiss).toHaveBeenCalledWith(ARRIVAL);
  });

  it("opens the page of a title on any other shelf", async () => {
    const onOpen = jest.fn();
    const drawn = await drawHome({ onOpen });

    await userEvent.press(drawn.getByRole("button", { name: "Dune" }));

    expect(onOpen).toHaveBeenCalledWith(DUNE);
  });

  it("hands what has just arrived to the television’s top shelf", async () => {
    await drawHome();

    expect(putOnTheTopShelf).toHaveBeenCalledWith([DUNE]);
  });

  it("empties the home screen’s row once nothing is left part-way through", async () => {
    const cache = aCache();

    await drawHome({ cache });

    expect(putOnWatchNext).toHaveBeenLastCalledWith([ARRIVAL], expect.anything());

    jest
      .mocked(useHomeRows)
      .mockReturnValue(
        someRows({ rails: [{ id: "recent", title: "Recently Added", items: [DUNE] }] }),
      );
    await act(async () => {
      cache.setQueryData(viewingQueries.progress().queryKey, [{ ...HALFWAY, isDismissed: true }]);
      await new Promise((resolve) => {
        setTimeout(resolve, 0);
      });
    });

    expect(putOnWatchNext).toHaveBeenLastCalledWith([], expect.anything());
  });

  it("tells the home screen where a title is up to in steps, not at every report while it plays", async () => {
    const cache = aCache();
    const movedTo = async (positionSeconds: number) => {
      await act(async () => {
        cache.setQueryData(viewingQueries.progress().queryKey, [{ ...HALFWAY, positionSeconds }]);
        await new Promise((resolve) => {
          setTimeout(resolve, 0);
        });
      });
    };

    await drawHome({ cache });

    expect(putOnWatchNext).toHaveBeenCalledTimes(1);

    await movedTo(3610);
    await movedTo(3620);

    expect(putOnWatchNext).toHaveBeenCalledTimes(1);

    await movedTo(3900);

    expect(putOnWatchNext).toHaveBeenCalledTimes(2);
  });

  it("asks for more shelves once the end of the page is near", async () => {
    const showMore = jest.fn();

    jest.mocked(useHomeRows).mockReturnValue(someRows({ hasMore: true, showMore }));

    const drawn = await drawHome();

    await fireEvent(drawn.getByText("Continue Watching"), "contentSizeChange", 1920, 1200);

    expect(showMore).toHaveBeenCalledTimes(1);
  });

  it("asks for no more shelves where there are none", async () => {
    const showMore = jest.fn();

    jest.mocked(useHomeRows).mockReturnValue(someRows({ hasMore: false, showMore }));

    const drawn = await drawHome();

    await fireEvent(drawn.getByText("Continue Watching"), "contentSizeChange", 1920, 1200);

    expect(showMore).not.toHaveBeenCalled();
  });

  describe("for a kids’ profile", () => {
    const KIDS_ROWS = someRows({
      rails: [
        { id: "resume", title: "Continue Watching", items: [ARRIVAL] },
        { id: "genre:animation", title: "Animation", items: [DUNE] },
      ],
    });

    beforeEach(() => {
      jest.mocked(useIsWatchingKids).mockReturnValue(true);
      jest.mocked(useKidsHomeRows).mockReturnValue(KIDS_ROWS);
    });

    it("draws a kids’ front page’s rows rather than everybody’s", async () => {
      const drawn = await drawHome();

      expect(drawn.getByText("Animation")).toBeTruthy();
      expect(drawn.queryByText("Recently Added")).toBeNull();
      expect(useKidsHomeRows).toHaveBeenLastCalledWith(
        "viewer",
        [LIBRARY],
        expect.anything(),
        true,
        true,
      );
      expect(useHomeRows).toHaveBeenLastCalledWith(null, [LIBRARY], expect.anything(), false, true);
    });

    it("features nothing across the top, and keeps nothing beneath the first shelf", async () => {
      const drawn = await drawHome({ favourites: [DUNE.id] });

      expect(drawn.queryByText(/Featuring/)).toBeNull();
      expect(drawn.queryByText("Favourites")).toBeNull();
    });

    it("stands its titles on posters, and what it is carrying on with on wide cards", async () => {
      const drawn = await drawHome();
      const widths = (drawn.root?.queryAll((node) => node.type === "View") ?? []).map(
        (node) => WidthSchema.safeParse(StyleSheet.flatten(node.props.style)).data?.width,
      );

      expect(widths).toContain(240);
      expect(widths).toContain(420);
      expect(widths).not.toContain(546);
    });

    it("draws the programmes it watches most as large round pictures, each opening its page", async () => {
      const onOpen = jest.fn();

      jest.mocked(useKidsHomeRows).mockReturnValue(
        someRows({
          rails: [{ id: "your-shows", title: "Your shows", items: [DUNE], isRound: true }],
        }),
      );

      const drawn = await drawHome({ onOpen });
      const widths = (drawn.root?.queryAll((node) => node.type === "View") ?? []).map(
        (node) => WidthSchema.safeParse(StyleSheet.flatten(node.props.style)).data?.width,
      );

      expect(widths).toContain(300);

      await userEvent.press(drawn.getByRole("button", { name: DUNE.title }));

      expect(onOpen).toHaveBeenCalledWith(DUNE);
    });

    it("features titles across the top until it has watched something", async () => {
      const cache = aCache();

      cache.setQueryData(viewingQueries.progress().queryKey, []);

      const drawn = await drawHome({ cache });

      expect(drawn.getByText(/Featuring/)).toBeTruthy();
    });

    it("still lets the remote move from shelf to shelf, carrying on from the first", async () => {
      const onPlay = jest.fn();
      const onOpen = jest.fn();
      const drawn = await drawHome({ onPlay, onOpen });

      await userEvent.press(drawn.getByRole("button", { name: "Arrival" }));
      await userEvent.press(drawn.getByRole("button", { name: "Dune" }));

      expect(onPlay).toHaveBeenCalledWith(ARRIVAL, 3600);
      expect(onOpen).toHaveBeenCalledWith(DUNE);
    });

    it("names the episodes on a favourite programme’s shelf", async () => {
      const pilot = aMedia({
        id: "00000000-0000-4000-8000-000000000003",
        title: "Pilot",
        seriesTitle: "The Programme",
        seasonNumber: 1,
        episodeNumber: 1,
      });

      jest.mocked(useKidsHomeRows).mockReturnValue(
        someRows({
          rails: [{ id: "show:programme", title: "The Programme", items: [pilot], showOf: pilot }],
        }),
      );

      const drawn = await drawHome();

      expect(drawn.getByText("S1 · E1  Pilot")).toBeTruthy();
    });

    it("hands the television’s top shelf what it is carrying on with", async () => {
      await drawHome();

      expect(putOnTheTopShelf).toHaveBeenLastCalledWith([ARRIVAL]);
    });

    it("hands the top shelf its first shelf where it is carrying on with nothing", async () => {
      jest
        .mocked(useKidsHomeRows)
        .mockReturnValue(
          someRows({ rails: [{ id: "genre:animation", title: "Animation", items: [DUNE] }] }),
        );

      await drawHome();

      expect(putOnTheTopShelf).toHaveBeenLastCalledWith([DUNE]);
    });

    it("empties the top shelf rather than leave somebody else’s titles on it", async () => {
      jest.mocked(useKidsHomeRows).mockReturnValue(someRows({ rails: [] }));

      await drawHome();

      expect(putOnTheTopShelf).toHaveBeenLastCalledWith([]);
    });

    it("sends the remote up from the first shelf to the bar, having nothing above it", async () => {
      const holder = createRef<View>();

      await render(<View ref={holder} />);

      const bar = holder.current;

      mockAskedUpTo.mockClear();
      await drawHome({ upTo: bar });

      expect(bar).not.toBeNull();
      expect(mockAskedUpTo).toHaveBeenCalledWith(bar);
    });

    it("draws what it is carrying on with by each programme’s own picture", async () => {
      jest.mocked(useKidsHomeRows).mockReturnValue(
        someRows({
          rails: [
            { id: "resume", title: "Continue Watching", items: [ARRIVAL], standsForShows: true },
          ],
        }),
      );

      const drawn = await drawHome();
      const pictures = (
        drawn.root?.queryAll((node) => node.type === "ViewManagerAdapter_ExpoImage") ?? []
      ).flatMap((node) => SourceSchema.parse(node.props.source).map((source) => source.uri));

      expect(pictures).toContain(`/api/media/${ARRIVAL.id}/image/backdrop?of=title&size=medium`);
    });

    it("plays an episode chosen on a favourite programme’s shelf, from where it was left", async () => {
      const pilot = aMedia({
        id: ARRIVAL.id,
        title: "Pilot",
        seriesTitle: "The Programme",
        seasonNumber: 1,
        episodeNumber: 1,
      });
      const onPlay = jest.fn();
      const onOpen = jest.fn();

      jest.mocked(useKidsHomeRows).mockReturnValue(
        someRows({
          rails: [{ id: "show:programme", title: "The Programme", items: [pilot], showOf: pilot }],
        }),
      );

      const drawn = await drawHome({ onPlay, onOpen });

      await userEvent.press(drawn.getByRole("button", { name: "The Programme" }));

      expect(onPlay).toHaveBeenCalledWith(pilot, 3600);
      expect(onOpen).not.toHaveBeenCalled();
    });

    it("waits for nothing to take turns across the top before drawing", async () => {
      const cache = aCache();

      cache.removeQueries({
        queryKey: libraryQueries.across([LIBRARY], { search: "", limit: 40, forHome: true })
          .queryKey,
      });

      const drawn = await drawHome({ cache });

      expect(drawn.getByText("Animation")).toBeTruthy();
    });
  });

  it("says when the remote goes down from the top of the page, and when it settles back there", async () => {
    const onLeaveTheTop = jest.fn();
    const drawn = await drawHome({ onLeaveTheTop });

    await fireEvent(drawn.getByRole("button", { name: "Arrival" }), "focus");

    expect(onLeaveTheTop).toHaveBeenLastCalledWith(true);

    await userEvent.press(drawn.getByText("Featuring Dune"));

    await waitFor(() => {
      expect(onLeaveTheTop).toHaveBeenLastCalledWith(false);
    });
  });

  it("stays where it is where the remote only passes over the top on its way back to a card", async () => {
    const onLeaveTheTop = jest.fn();
    const drawn = await drawHome({ onLeaveTheTop });

    await fireEvent.press(drawn.getByText("Featuring Dune"));
    await fireEvent(drawn.getByRole("button", { name: "Arrival" }), "focus");
    await act(async () => {
      await new Promise((resolve) => {
        setTimeout(resolve, 150);
      });
    });

    expect(onLeaveTheTop.mock.calls).toEqual([[true]]);
  });
});
