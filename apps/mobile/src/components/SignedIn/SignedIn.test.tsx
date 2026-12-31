import { createElement as mockCreateElement } from "react";
import { BackHandler, Text as mockText } from "react-native";
import { verbatimMessage } from "@ValenceI18n/verbatimMessage";
import { act, render, userEvent, waitFor } from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Image } from "expo-image";
import { forgetPlatform, installPlatform } from "@ValenceClient/platform/installPlatform";
import { aFakePlatform } from "@ValenceClient/testing/aFakePlatform";
import { fetchSession, signOut } from "@ValenceClient/session/auth";
import { stopWakingThisPhone } from "@ValenceMobile/push/stopWakingThisPhone";
import {
  fetchItemsAcross,
  fetchLibraries,
  fetchLibraryItems,
  fetchMediaDetail,
} from "@ValenceClient/library/fetchLibrary";
import { askedOfEachLibrary } from "@ValenceClient/testing/askedOfEachLibrary";
import { startPlaybackSession } from "@ValenceClient/playback/startPlaybackSession";
import { fetchComingUp, fetchShow, fetchShows } from "@ValenceClient/library/fetchShows";
import { fetchProfiles } from "@ValenceClient/profiles/fetchProfiles";
import { fetchProfileList } from "@ValenceClient/profiles/fetchProfileList";
import { ShowDetailSchema } from "@ValenceContracts/schemas/Show";
import { PROFILE_COLOURS, ViewerProfileSchema } from "@ValenceContracts/schemas/ViewerProfile";
import { theFakePlayer } from "@ValenceMobile/testing/theFakePlayer";
import { allowRealtimeClientToStart } from "@ValenceClient/realtime/getRealtimeClient";
import {
  LibrarySchema,
  MediaDetailSchema,
  MediaSummarySchema,
} from "@ValenceContracts/schemas/Library";
import { scanACode } from "@ValenceMobile/platform/scanACode";
import { useNotificationTaps } from "@ValenceMobile/push/useNotificationTaps";
import { SignedIn } from "@ValenceMobile/components/SignedIn/SignedIn";
import type { ReactNode } from "react";
import type { WatchPartyState } from "@ValenceClient/party/useWatchParty";
import type { RealtimeClient } from "@ValenceClient/realtime/createRealtimeClient";
import { aPartyMember } from "@ValenceClient/testing/aPartyMember";
import { aWatchParty } from "@ValenceClient/testing/aWatchParty";
import { aWatchPartyStateWith } from "@ValenceClient/testing/aWatchPartyStateWith";
import { PLUS_JAKARTA_SANS_AS_STORED } from "@ValenceContracts/schemas/LetterFont";
import { fetchScreenTime } from "@ValenceClient/screenTime/fetchScreenTime";
import { screenTimeQueries } from "@ValenceClient/query/screenTimeQueries";
import type { ScreenTimeStanding } from "@ValenceContracts/schemas/ScreenTime";
import { profileQueries } from "@ValenceClient/query/profileQueries";
import { viewingQueries } from "@ValenceClient/query/viewingQueries";

jest.mock("@ValenceClient/session/auth");
jest.mock("@ValenceMobile/components/APageStack/CARDS_ARE_SHEETS", () => ({
  CARDS_ARE_SHEETS: false,
}));
jest.mock("@ValenceMobile/platform/scanACode", () => ({ scanACode: jest.fn() }));
jest.mock("@ValenceMobile/push/useNotificationTaps", () => ({ useNotificationTaps: jest.fn() }));
jest.mock("@ValenceMobile/push/stopWakingThisPhone");
jest.mock("@ValenceMobile/components/ATelevisionToSignIn/ATelevisionToSignIn", () => ({
  ATelevisionToSignIn: ({ code, askedFrom }: { code: string; askedFrom: string | null }) =>
    mockCreateElement(mockText, null, `Signing in ${code} from ${askedFrom ?? "nowhere"}`),
}));
jest.mock("@ValenceClient/library/fetchLibrary");
jest.mock("@ValenceClient/playback/startPlaybackSession");
jest.mock("@ValenceClient/library/fetchShows");
jest.mock("@ValenceClient/profiles/fetchProfiles");
jest.mock("@ValenceClient/profiles/fetchProfileList");
jest.mock("@ValenceClient/screenTime/fetchScreenTime");
const mockPartyHeld: { current: WatchPartyState | null } = { current: null };

jest.mock("@ValenceClient/party/useWatchParty", () => {
  const actual = jest.requireActual<{
    useWatchParty: (client: RealtimeClient) => WatchPartyState;
  }>("@ValenceClient/party/useWatchParty");

  return {
    ...actual,
    useWatchParty: (client: RealtimeClient) =>
      mockPartyHeld.current ?? actual.useWatchParty(client),
  };
});

const mockListening: { invitedTo: string | null } = { invitedTo: null };

jest.mock("@ValenceClient/party/useListenAlong", () => {
  const actual = jest.requireActual<{
    useListenAlong: (watchParty: WatchPartyState, invitedTo: string | null) => void;
  }>("@ValenceClient/party/useListenAlong");

  return {
    useListenAlong: (watchParty: WatchPartyState, invitedTo: string | null) => {
      mockListening.invitedTo = invitedTo;
      actual.useListenAlong(watchParty, invitedTo);
    },
  };
});

jest.mock("@ValenceClient/realtime/getRealtimeClient", () => ({
  ...jest.requireActual<object>("@ValenceClient/realtime/getRealtimeClient"),
  allowRealtimeClientToStart: jest.fn(),
}));

const A_SESSION = {
  id: "MllMpJgdqC9rKsdlZjN23KwuRYubAfQF",
  name: "Dan",
  email: "dan@getvalence.app",
  emailVerified: true,
};

const A_LIBRARY = LibrarySchema.parse({
  id: "3fa85f64-5717-4562-b3fc-2c963f66afa7",
  name: "Films",
  kind: "movies",
  path: "/media/films",
  itemCount: 1,
  lastScannedAt: null,
  defaultAudioLanguage: null,
  filesAtOnce: null,
  takesRequests: true,
  requestProfileId: null,
  requestPath: null,
});

const ARRIVAL = MediaSummarySchema.parse({
  id: "3fa85f64-5717-4562-b3fc-2c963f66afa6",
  libraryId: A_LIBRARY.id,
  title: "Arrival",
  year: 2016,
  durationSeconds: 6960,
  addedAt: "2026-01-01T00:00:00.000Z",
  width: 3840,
  height: 2160,
  videoCodec: "hevc",
  videoRange: "SDR",
});

const ARRIVAL_IN_FULL = MediaDetailSchema.parse({
  ...ARRIVAL,
  container: "mkv",
  bitrateKbps: 12000,
  audioStreams: [
    { index: 1, codec: "eac3", channels: 6, language: "eng", isDefault: true, isAtmos: false },
  ],
  subtitleStreams: [],
  metadata: {
    overview: "Linguists meet a ship.",
    hasPoster: false,
    hasBackdrop: false,
    hasLogo: false,
  },
});

const ONLY_ONE = ViewerProfileSchema.parse({
  id: "3fa85f64-5717-4562-b3fc-2c963f66afb2",
  name: "Mark",
  colour: PROFILE_COLOURS[0],
  avatar: { kind: "initial", font: PLUS_JAKARTA_SANS_AS_STORED },
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
});

const FREE: ScreenTimeStanding = {
  state: "free",
  allowanceSeconds: null,
  usedSeconds: 0,
  leftSeconds: null,
  bedtime: null,
  secondsUntilChange: null,
  mayAskForMore: false,
};

const around = (children: ReactNode) => (
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    {children}
  </QueryClientProvider>
);

beforeEach(() => {
  installPlatform(aFakePlatform({ serverAddress: () => "http://one.local:8420" }));
  jest.mocked(stopWakingThisPhone).mockReset().mockResolvedValue(undefined);
  jest.mocked(signOut).mockReset().mockResolvedValue(true);
  jest.mocked(fetchSession).mockReset().mockResolvedValue(A_SESSION);
  jest.mocked(fetchLibraries).mockReset().mockResolvedValue([]);
  jest.mocked(fetchLibraryItems).mockReset().mockResolvedValue({ items: [], total: 0 });
  jest
    .mocked(fetchItemsAcross)
    .mockReset()
    .mockImplementation(askedOfEachLibrary(jest.mocked(fetchLibraryItems)));
  jest.mocked(fetchMediaDetail).mockReset();
  jest.mocked(fetchComingUp).mockReset().mockResolvedValue([]);
  jest.mocked(fetchProfiles).mockReset().mockResolvedValue([]);
  jest
    .mocked(fetchProfileList)
    .mockReset()
    .mockResolvedValue({
      profiles: [ONLY_ONE],
      chosenProfileId: ONLY_ONE.id,
    });
  jest
    .mocked(startPlaybackSession)
    .mockReset()
    .mockReturnValue(new Promise(() => undefined));
  jest.mocked(fetchScreenTime).mockReset().mockResolvedValue(FREE);
});

const withOneTitle = () => {
  jest.mocked(fetchLibraries).mockResolvedValue([A_LIBRARY]);
  jest.mocked(fetchLibraryItems).mockResolvedValue({ items: [ARRIVAL], total: 1 });
  jest.mocked(fetchMediaDetail).mockResolvedValue(ARRIVAL_IN_FULL);
};

afterEach(() => {
  jest.useRealTimers();
  forgetPlatform();
});

describe("SignedIn", () => {
  it("shows the library once there is a session to read it with", async () => {
    const drawn = await render(
      around(<SignedIn litBy={null} onOut={jest.fn()} onElsewhere={jest.fn()} />),
    );

    await waitFor(() => {
      expect(drawn.getByLabelText("What to show")).toBeTruthy();
    });
  });

  it("asks nothing of the library before the session has answered", async () => {
    jest.mocked(fetchSession).mockReturnValue(new Promise(() => undefined));

    await render(around(<SignedIn litBy={null} onOut={jest.fn()} onElsewhere={jest.fn()} />));

    expect(fetchLibraries).not.toHaveBeenCalled();
  });

  it("signs out and says so", async () => {
    const onOut = jest.fn();
    const drawn = await render(
      around(<SignedIn litBy={null} onOut={onOut} onElsewhere={jest.fn()} />),
    );

    await userEvent.press(await drawn.findByText("Account"));
    await userEvent.press(await drawn.findByText("Sign out"));

    await waitFor(() => {
      expect(signOut).toHaveBeenCalled();
      expect(onOut).toHaveBeenCalled();
    });
  });

  it("signs out before pointing the phone at a different server", async () => {
    const onElsewhere = jest.fn();
    const drawn = await render(
      around(<SignedIn litBy={null} onOut={jest.fn()} onElsewhere={onElsewhere} />),
    );

    await userEvent.press(await drawn.findByText("Account"));
    await userEvent.press(await drawn.findByText("Change server"));

    await waitFor(() => {
      expect(onElsewhere).toHaveBeenCalled();
    });
    expect(signOut).toHaveBeenCalled();
  });

  it("points the phone at a different server even where the one it leaves cannot be reached", async () => {
    jest.mocked(signOut).mockRejectedValue(new Error("unreachable"));
    const onElsewhere = jest.fn();
    const drawn = await render(
      around(<SignedIn litBy={null} onOut={jest.fn()} onElsewhere={onElsewhere} />),
    );

    await userEvent.press(await drawn.findByText("Account"));
    await userEvent.press(await drawn.findByText("Change server"));

    await waitFor(() => {
      expect(onElsewhere).toHaveBeenCalled();
    });
  });

  it("points the phone at a different server once however often it is pressed", async () => {
    let signedOut: (done: boolean) => void = () => undefined;
    jest.mocked(signOut).mockReturnValue(
      new Promise((resolve) => {
        signedOut = resolve;
      }),
    );
    const onElsewhere = jest.fn();
    const drawn = await render(
      around(<SignedIn litBy={null} onOut={jest.fn()} onElsewhere={onElsewhere} />),
    );

    await userEvent.press(await drawn.findByText("Account"));
    await userEvent.press(await drawn.findByText("Change server"));
    await userEvent.press(await drawn.findByText("Change server"));
    signedOut(true);

    await waitFor(() => {
      expect(onElsewhere).toHaveBeenCalledTimes(1);
    });
    expect(signOut).toHaveBeenCalledTimes(1);
  });

  it("points the phone at a different server after a few seconds where the one it leaves does not answer", async () => {
    jest.mocked(signOut).mockReturnValue(new Promise(() => undefined));
    const onElsewhere = jest.fn();
    const drawn = await render(
      around(<SignedIn litBy={null} onOut={jest.fn()} onElsewhere={onElsewhere} />),
    );

    await userEvent.press(await drawn.findByText("Account"));
    jest.useFakeTimers();
    await userEvent.press(await drawn.findByText("Change server"));

    expect(onElsewhere).not.toHaveBeenCalled();

    await act(async () => {
      await jest.advanceTimersByTimeAsync(4000);
    });
    jest.useRealTimers();

    await waitFor(() => {
      expect(onElsewhere).toHaveBeenCalled();
    });
  });

  it("never signs out of the server chosen next where leaving the last took too long", async () => {
    let woken: () => void = () => undefined;
    jest.mocked(stopWakingThisPhone).mockReturnValue(
      new Promise((resolve) => {
        woken = resolve;
      }),
    );
    let current = "http://one.local:8420";
    installPlatform(aFakePlatform({ serverAddress: () => current }));
    const onElsewhere = jest.fn();
    const drawn = await render(
      around(<SignedIn litBy={null} onOut={jest.fn()} onElsewhere={onElsewhere} />),
    );

    await userEvent.press(await drawn.findByText("Account"));
    jest.useFakeTimers();
    await userEvent.press(await drawn.findByText("Change server"));
    await act(async () => {
      await jest.advanceTimersByTimeAsync(4000);
    });
    jest.useRealTimers();

    await waitFor(() => {
      expect(onElsewhere).toHaveBeenCalled();
    });

    current = "http://two.local:8420";
    await act(async () => {
      woken();
      await Promise.resolve();
    });

    expect(signOut).not.toHaveBeenCalled();
  });

  it("forgets the pictures it kept once somebody has signed out, without holding them up", async () => {
    const happened: string[] = [];
    jest.spyOn(Image, "clearDiskCache").mockImplementationOnce(
      () =>
        new Promise((emptied) => {
          setTimeout(() => {
            happened.push("emptied");
            emptied(true);
          }, 10);
        }),
    );
    const onOut = jest.fn(() => {
      happened.push("out");
    });
    const drawn = await render(
      around(<SignedIn litBy={null} onOut={onOut} onElsewhere={jest.fn()} />),
    );

    await userEvent.press(await drawn.findByText("Account"));
    await userEvent.press(await drawn.findByText("Sign out"));

    await waitFor(() => {
      expect(happened).toEqual(["out", "emptied"]);
    });
  });

  it("forgets the pictures it kept even where signing out fails", async () => {
    jest.mocked(signOut).mockRejectedValue(new Error("unreachable"));
    const emptied = jest.spyOn(Image, "clearDiskCache");

    emptied.mockClear();

    const drawn = await render(
      around(<SignedIn litBy={null} onOut={jest.fn()} onElsewhere={jest.fn()} />),
    );

    await userEvent.press(await drawn.findByText("Account"));
    await userEvent.press(await drawn.findByText("Sign out"));

    await waitFor(() => {
      expect(emptied).toHaveBeenCalled();
    });
  });

  it("opens the socket while somebody is signed in, and closes it once they are not", async () => {
    jest.mocked(allowRealtimeClientToStart).mockClear();

    const drawn = await render(
      around(<SignedIn litBy={null} onOut={jest.fn()} onElsewhere={jest.fn()} />),
    );

    await waitFor(() => {
      expect(allowRealtimeClientToStart).toHaveBeenLastCalledWith(true);
    });

    await drawn.unmount();

    expect(allowRealtimeClientToStart).toHaveBeenLastCalledWith(false);
  });

  it("keeps the title beneath the player, so coming out finds it as it was", async () => {
    withOneTitle();

    const drawn = await render(
      around(<SignedIn litBy={null} onOut={jest.fn()} onElsewhere={jest.fn()} />),
    );

    await userEvent.press(await drawn.findByText("Films"));
    await userEvent.press(await drawn.findByLabelText("Arrival"));
    await userEvent.press(await drawn.findByText("Play"));

    await waitFor(() => {
      expect(startPlaybackSession).toHaveBeenCalled();
    });
    expect(drawn.queryAllByText("Linguists meet a ship.")).toEqual([]);
    expect(
      drawn.getAllByText("Linguists meet a ship.", { includeHiddenElements: true }).length,
    ).toBeGreaterThan(0);

    await userEvent.press(drawn.getByLabelText("Stop watching"));

    expect((await drawn.findAllByText("Linguists meet a ship.")).length).toBeGreaterThan(0);
  });

  it("scans a television’s code from the corner of the library, and signs it in", async () => {
    jest.mocked(scanACode).mockResolvedValue({
      kind: "read",
      text: "http://192.168.1.20:8420/device?user_code=ABCD1234",
    });

    const drawn = await render(
      around(<SignedIn litBy={null} onOut={jest.fn()} onElsewhere={jest.fn()} />),
    );

    await userEvent.press(await drawn.findByLabelText("Sign in to a TV"));

    expect(
      await drawn.findByText("Signing in ABCD1234 from http://192.168.1.20:8420"),
    ).toBeTruthy();
  });

  it("opens the title a tapped notification leads to", async () => {
    withOneTitle();

    const drawn = await render(
      around(<SignedIn litBy={null} onOut={jest.fn()} onElsewhere={jest.fn()} />),
    );
    const [[followTap] = []] = jest.mocked(useNotificationTaps).mock.calls.slice(-1);

    await act(() => {
      followTap?.(`/?item=${ARRIVAL.id}`);
    });

    await waitFor(() => {
      expect(drawn.getByText("Linguists meet a ship.")).toBeTruthy();
    });
  });

  it("opens the player over everything for the watch party a tapped invitation asks them into", async () => {
    withOneTitle();

    const drawn = await render(
      around(<SignedIn litBy={null} onOut={jest.fn()} onElsewhere={jest.fn()} />),
    );

    expect(await drawn.findByLabelText("What to show")).toBeTruthy();

    const [[followTap] = []] = jest.mocked(useNotificationTaps).mock.calls.slice(-1);

    await act(() => {
      followTap?.(`/watch/${ARRIVAL.id}?party=p-1`);
    });

    await waitFor(() => {
      expect(drawn.queryByLabelText("What to show")).toBeNull();
    });
    expect(drawn.getByLabelText("What to show", { includeHiddenElements: true })).toBeTruthy();
  });

  it("follows no invitation into a watch party for a profile kept from them", async () => {
    withOneTitle();

    const kept = ViewerProfileSchema.parse({ ...ONLY_ONE, mayJoinParties: false });

    jest.mocked(fetchProfileList).mockResolvedValue({ profiles: [kept], chosenProfileId: kept.id });

    const drawn = await render(
      around(<SignedIn litBy={null} onOut={jest.fn()} onElsewhere={jest.fn()} />),
    );

    expect(await drawn.findByLabelText("What to show")).toBeTruthy();
    await act(async () => {
      await new Promise((settled) => {
        setTimeout(settled, 0);
      });
    });

    const [[followTap] = []] = jest.mocked(useNotificationTaps).mock.calls.slice(-1);

    await act(() => {
      followTap?.(`/watch/${ARRIVAL.id}?party=p-1`);
    });

    expect(drawn.getByLabelText("What to show")).toBeTruthy();
    expect(startPlaybackSession).not.toHaveBeenCalled();
  });

  it("opens a title when somebody presses its poster", async () => {
    withOneTitle();

    const drawn = await render(
      around(<SignedIn litBy={null} onOut={jest.fn()} onElsewhere={jest.fn()} />),
    );

    await userEvent.press(await drawn.findByText("Films"));
    await userEvent.press(await drawn.findByLabelText("Arrival"));

    await waitFor(() => {
      expect(drawn.getByText("Linguists meet a ship.")).toBeTruthy();
    });
  });

  it("plays the title they were looking at, not some other one", async () => {
    withOneTitle();

    const drawn = await render(
      around(<SignedIn litBy={null} onOut={jest.fn()} onElsewhere={jest.fn()} />),
    );

    await userEvent.press(await drawn.findByText("Films"));
    await userEvent.press(await drawn.findByLabelText("Arrival"));

    await userEvent.press(await drawn.findByText("Play"));

    await waitFor(() => {
      expect(startPlaybackSession).toHaveBeenCalledWith(
        ARRIVAL.id,
        expect.anything(),
        expect.any(String),
        0,
        undefined,
        "auto",
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        "opened",
        [],
        undefined,
      );
    });
  });

  it("goes back to the library from a title", async () => {
    withOneTitle();

    const drawn = await render(
      around(<SignedIn litBy={null} onOut={jest.fn()} onElsewhere={jest.fn()} />),
    );

    await userEvent.press(await drawn.findByText("Films"));
    await userEvent.press(await drawn.findByLabelText("Arrival"));

    await userEvent.press(await drawn.findByLabelText("Close"));

    expect(await drawn.findByLabelText("What to show")).toBeTruthy();
  });

  it("goes back with the back button, out of the player, then off the title, then out of the app", async () => {
    const answering: Parameters<typeof BackHandler.addEventListener>[1][] = [];
    const pressBack = () =>
      [...answering]
        .reverse()
        .some((answer) => answer({ type: "hardwareBackPress", timeStamp: 0 }) === true);

    jest.spyOn(BackHandler, "addEventListener").mockImplementation((_event, answer) => {
      answering.push(answer);

      return {
        remove: () => {
          answering.splice(answering.indexOf(answer), 1);
        },
      };
    });
    withOneTitle();

    const drawn = await render(
      around(<SignedIn litBy={null} onOut={jest.fn()} onElsewhere={jest.fn()} />),
    );

    await userEvent.press(await drawn.findByText("Films"));
    await userEvent.press(await drawn.findByLabelText("Arrival"));
    await userEvent.press(await drawn.findByText("Play"));
    await drawn.findByLabelText("Stop watching");

    await act(() => {
      expect(pressBack()).toBe(true);
    });
    expect(drawn.queryByLabelText("Stop watching")).toBeNull();
    expect((await drawn.findAllByText("Linguists meet a ship.")).length).toBeGreaterThan(0);

    await act(() => {
      expect(pressBack()).toBe(true);
    });
    expect(await drawn.findByLabelText("What to show")).toBeTruthy();

    expect(pressBack()).toBe(false);
  });

  it("takes a child’s profile home from the calendar, which it does not have", async () => {
    const cache = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const drawn = await render(
      <QueryClientProvider client={cache}>
        <SignedIn litBy={null} onOut={jest.fn()} onElsewhere={jest.fn()} />
      </QueryClientProvider>,
    );

    await userEvent.press(await drawn.findByRole("button", { name: "Calendar" }));

    expect(drawn.getByRole("button", { name: "Calendar", selected: true })).toBeTruthy();

    await act(() => {
      cache.setQueryData(
        profileQueries.watching().queryKey,
        ViewerProfileSchema.parse({ ...ONLY_ONE, isKids: true }),
      );
    });

    await waitFor(() => {
      expect(drawn.queryByRole("button", { name: "Calendar" })).toBeNull();
    });
    expect(drawn.getAllByRole("button", { name: "Home", selected: true })).toHaveLength(2);
  });

  describe("when an episode plays to its end", () => {
    const SHOWS = { ...A_LIBRARY, kind: "shows" as const };

    const anEpisode = (n: number) =>
      MediaSummarySchema.parse({
        id: `3fa85f64-5717-4562-b3fc-2c963f66af0${n.toString()}`,
        libraryId: A_LIBRARY.id,
        title: `Episode ${n.toString()}`,
        year: null,
        durationSeconds: 2640,
        width: 1920,
        height: 1080,
        videoCodec: "hevc",
        videoRange: "SDR",
        addedAt: "2026-01-01T00:00:00.000Z",
        seriesTitle: "Severance",
        seasonNumber: 1,
        episodeNumber: n,
      });

    const THREE = [anEpisode(1), anEpisode(2), anEpisode(3)];

    const asksAfter = (askStillWatchingAfter: number, isKids = false) => {
      const dan = ViewerProfileSchema.parse({
        id: "3fa85f64-5717-4562-b3fc-2c963f66afb1",
        name: "Dan",
        colour: PROFILE_COLOURS[0],
        avatar: { kind: "initial", font: PLUS_JAKARTA_SANS_AS_STORED },
        askStillWatchingAfter,
        isKids,
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
      });

      jest.mocked(fetchProfiles).mockResolvedValue([dan]);
      jest.mocked(fetchProfileList).mockResolvedValue({ profiles: [dan], chosenProfileId: dan.id });
    };

    const intoTheFirstEpisode = async () => {
      jest.mocked(fetchLibraries).mockResolvedValue([SHOWS]);
      jest.mocked(fetchLibraryItems).mockResolvedValue({ items: THREE, total: THREE.length });
      jest.mocked(fetchShows).mockResolvedValue([
        {
          id: "severance",
          libraryId: A_LIBRARY.id,
          title: "Severance",
          seasonCount: 1,
          episodeCount: 3,
          latestAddedAt: "2026-01-01T00:00:00.000Z",
          coverMediaId: THREE[0]!.id,
          seriesId: null,
        },
      ]);
      jest.mocked(fetchShow).mockResolvedValue(
        ShowDetailSchema.parse({
          id: "severance",
          libraryId: A_LIBRARY.id,
          title: "Severance",
          seasonCount: 1,
          episodeCount: 3,
          latestAddedAt: "2026-01-01T00:00:00.000Z",
          coverMediaId: THREE[0]!.id,
          seasons: [{ seasonNumber: 1, episodes: THREE }],
        }),
      );
      jest.mocked(fetchMediaDetail).mockImplementation((mediaId) =>
        Promise.resolve(
          MediaDetailSchema.parse({
            ...(THREE.find((episode) => episode.id === mediaId) ?? THREE[0]),
            container: "mkv",
            bitrateKbps: 6000,
            audioStreams: ARRIVAL_IN_FULL.audioStreams,
            subtitleStreams: [],
            metadata: {
              overview: "",
              hasPoster: false,
              hasBackdrop: false,
              hasLogo: false,
              seriesTitle: "Severance",
            },
          }),
        ),
      );
      jest.mocked(startPlaybackSession).mockResolvedValue({
        kind: "started",
        session: {
          sessionId: "a-session",
          delivery: { kind: "direct", url: "/file" },
          mode: "Direct play",
          plan: {
            mediaId: THREE[0]!.id,
            container: {
              kind: "passthrough",
              reason: { code: "ClientSupportsSource", detail: verbatimMessage("") },
            },
            video: {
              kind: "passthrough",
              reason: { code: "ClientSupportsSource", detail: verbatimMessage("") },
            },
            audio: {
              kind: "passthrough",
              streamIndex: 1,
              reason: { code: "ClientSupportsSource", detail: verbatimMessage("") },
            },
            subtitles: {
              kind: "none",
              reason: { code: "ClientSupportsSource", detail: verbatimMessage("") },
            },
          },
          warnings: [],
          reuse: null,
          keptCopies: [],
        },
      });

      const drawn = await render(
        around(<SignedIn litBy={null} onOut={jest.fn()} onElsewhere={jest.fn()} />),
      );

      await userEvent.press(await drawn.findByText("Shows"));
      await userEvent.press(await drawn.findByLabelText("Severance"));
      await waitFor(() => {
        expect(drawn.getByLabelText("Play Episode 1")).toBeTruthy();
      });
      await userEvent.press(drawn.getByLabelText("Play Episode 1"));
      await waitFor(() => {
        expect(drawn.getByLabelText("Stop watching")).toBeTruthy();
      });

      return drawn;
    };

    const itEnds = async () => {
      await act(() => {
        theFakePlayer.duration = 3000;
        theFakePlayer.say("playToEnd", { isPlaying: false });
      });
    };

    const inAPartyAs = (role: "host" | "guest") => {
      const send = jest.fn();

      mockPartyHeld.current = aWatchPartyStateWith(jest.fn, {
        party: aWatchParty({ mediaId: THREE[0]!.id, members: [aPartyMember({ role })] }),
        referenceSeconds: 0,
        send,
      });

      return send;
    };

    afterEach(() => {
      mockPartyHeld.current = null;
    });

    it("moves the whole watch party on to the next one, for whoever runs it", async () => {
      asksAfter(0);

      const send = inAPartyAs("host");

      await intoTheFirstEpisode();

      const startedBefore = jest.mocked(startPlaybackSession).mock.calls.length;

      await itEnds();

      await waitFor(() => {
        expect(send).toHaveBeenCalledWith({ kind: "changeWhatIsPlaying", mediaId: THREE[1]!.id });
      });
      expect(jest.mocked(startPlaybackSession).mock.calls.length).toBe(startedBefore);
    });

    it("asks whoever runs the watch party whether anybody is still watching, as it would alone", async () => {
      asksAfter(1);

      const send = inAPartyAs("host");
      const drawn = await intoTheFirstEpisode();

      await itEnds();
      await waitFor(() => {
        expect(send).toHaveBeenCalledTimes(1);
      });
      await itEnds();
      await waitFor(() => {
        expect(drawn.getByText("Are you still watching?")).toBeTruthy();
      });

      await userEvent.press(drawn.getByText("Still watching"));

      await waitFor(() => {
        expect(send).toHaveBeenLastCalledWith({
          kind: "changeWhatIsPlaying",
          mediaId: THREE[1]!.id,
        });
      });
    });

    it("keeps a guest at the end until the watch party moves on", async () => {
      asksAfter(0);

      const send = inAPartyAs("guest");
      const drawn = await intoTheFirstEpisode();
      const startedBefore = jest.mocked(startPlaybackSession).mock.calls.length;

      await itEnds();

      expect(send).not.toHaveBeenCalled();
      expect(drawn.getByLabelText("Stop watching")).toBeTruthy();
      expect(jest.mocked(startPlaybackSession).mock.calls.length).toBe(startedBefore);
    });

    it("plays the next one in the season", async () => {
      asksAfter(0);

      await intoTheFirstEpisode();
      await itEnds();

      await waitFor(() => {
        expect(jest.mocked(startPlaybackSession).mock.calls.at(-1)?.[0]).toBe(THREE[1]!.id);
      });
    });

    it("never plays the next one by itself for a kids’ profile", async () => {
      asksAfter(0, true);

      const drawn = await intoTheFirstEpisode();
      const startedBefore = jest.mocked(startPlaybackSession).mock.calls.length;

      await itEnds();

      await waitFor(() => {
        expect(drawn.queryByLabelText("Stop watching")).toBeNull();
      });
      expect(jest.mocked(startPlaybackSession).mock.calls.length).toBe(startedBefore);
      expect(drawn.queryByText("Are you still watching?")).toBeNull();
    });

    it("asks first once as many have followed as the profile allows", async () => {
      asksAfter(1);

      const drawn = await intoTheFirstEpisode();

      await itEnds();
      await waitFor(() => {
        expect(jest.mocked(startPlaybackSession).mock.calls.at(-1)?.[0]).toBe(THREE[1]!.id);
      });
      await waitFor(() => {
        expect(drawn.getByLabelText("Stop watching")).toBeTruthy();
      });
      await itEnds();

      await waitFor(() => {
        expect(drawn.getByText("Are you still watching?")).toBeTruthy();
      });
    });

    it("asks instead of playing, not over the top of something already started", async () => {
      asksAfter(1);

      const drawn = await intoTheFirstEpisode();

      await itEnds();
      await waitFor(() => {
        expect(drawn.getByLabelText("Stop watching")).toBeTruthy();
      });

      const startedBefore = jest.mocked(startPlaybackSession).mock.calls.length;

      await itEnds();
      await waitFor(() => {
        expect(drawn.getByText("Are you still watching?")).toBeTruthy();
      });

      expect(jest.mocked(startPlaybackSession).mock.calls.length).toBe(startedBefore);
    });

    it("carries on when they say they are still there", async () => {
      asksAfter(1);

      const drawn = await intoTheFirstEpisode();

      await itEnds();
      await waitFor(() => {
        expect(drawn.getByLabelText("Stop watching")).toBeTruthy();
      });
      await itEnds();
      await waitFor(() => {
        expect(drawn.getByText("Still watching")).toBeTruthy();
      });

      await userEvent.press(drawn.getByText("Still watching"));

      await waitFor(() => {
        expect(jest.mocked(startPlaybackSession).mock.calls.at(-1)?.[0]).toBe(THREE[2]!.id);
      });
    });
  });

  describe("screen time", () => {
    const COUNTING: ScreenTimeStanding = {
      ...FREE,
      state: "counting",
      allowanceSeconds: 3600,
      usedSeconds: 3000,
      leftSeconds: 600,
    };

    const UP: ScreenTimeStanding = { ...COUNTING, state: "up", usedSeconds: 3600, leftSeconds: 0 };

    /**
     * Draws the phone signed in with screen time counting down, once it has been read.
     *
     * @returns What was drawn, and the cache, to change the screen time in.
     */
    const drawCounting = async () => {
      jest.mocked(fetchScreenTime).mockResolvedValue(COUNTING);

      const cache = new QueryClient({ defaultOptions: { queries: { retry: false } } });
      const drawn = await render(
        <QueryClientProvider client={cache}>
          <SignedIn litBy={null} onOut={jest.fn()} onElsewhere={jest.fn()} />
        </QueryClientProvider>,
      );

      await waitFor(() => {
        expect(cache.getQueryData(screenTimeQueries.mine().queryKey)).toEqual(COUNTING);
      });

      return { cache, drawn };
    };

    /**
     * Has the screen time run out.
     *
     * @param cache - Where the screen time is held.
     */
    const runOut = async (cache: QueryClient) => {
      jest.mocked(fetchScreenTime).mockResolvedValue(UP);
      await act(() => {
        cache.setQueryData(screenTimeQueries.mine().queryKey, UP);
      });
    };

    afterEach(() => {
      mockPartyHeld.current = null;
    });

    it("leaves the party, and the listening party it was asked into, as it covers everything", async () => {
      withOneTitle();

      const party = aWatchPartyStateWith(jest.fn);

      mockPartyHeld.current = party;

      const { cache, drawn } = await drawCounting();

      expect(await drawn.findByLabelText("What to show")).toBeTruthy();

      const [[followTap] = []] = jest.mocked(useNotificationTaps).mock.calls.slice(-1);

      await act(() => {
        followTap?.("/music?party=l-1");
      });

      expect(mockListening.invitedTo).toBe("l-1");

      await runOut(cache);

      expect(await drawn.findByText("That’s it for today")).toBeTruthy();
      expect(party.leave).toHaveBeenCalled();
      expect(mockListening.invitedTo).toBeNull();
    });

    it("closes the film playing as coming out of it would, reading progress again", async () => {
      withOneTitle();

      const { cache, drawn } = await drawCounting();
      const asking = jest.spyOn(cache, "invalidateQueries");

      await userEvent.press(await drawn.findByText("Films"));
      await userEvent.press(await drawn.findByLabelText("Arrival"));
      await userEvent.press(await drawn.findByText("Play"));
      await drawn.findByLabelText("Stop watching");
      asking.mockClear();

      await runOut(cache);

      expect(await drawn.findByText("That’s it for today")).toBeTruthy();
      expect(drawn.queryByLabelText("Stop watching", { includeHiddenElements: true })).toBeNull();
      expect(asking).toHaveBeenCalledWith({ queryKey: viewingQueries.progress().queryKey });
    });

    it("opens nothing beneath it, from a notification or an invitation", async () => {
      withOneTitle();
      jest.mocked(fetchScreenTime).mockResolvedValue(UP);

      const drawn = await render(
        around(<SignedIn litBy={null} onOut={jest.fn()} onElsewhere={jest.fn()} />),
      );

      expect(await drawn.findByText("That’s it for today")).toBeTruthy();

      const behind = (
        await drawn.findAllByText("Linguists meet a ship.", { includeHiddenElements: true })
      ).length;
      const [[followTap] = []] = jest.mocked(useNotificationTaps).mock.calls.slice(-1);

      await act(() => {
        followTap?.(`/?item=${ARRIVAL.id}`);
        followTap?.(`/watch/${ARRIVAL.id}?party=p-1`);
      });
      await act(async () => {
        await new Promise((settled) => {
          setTimeout(settled, 0);
        });
      });

      expect(
        drawn.queryAllByText("Linguists meet a ship.", { includeHiddenElements: true }),
      ).toHaveLength(behind);
      expect(startPlaybackSession).not.toHaveBeenCalled();
    });

    it("says nothing more of the last five minutes once more time is given", async () => {
      const { cache, drawn } = await drawCounting();

      await act(() => {
        cache.setQueryData(screenTimeQueries.mine().queryKey, {
          ...COUNTING,
          usedSeconds: 3360,
          leftSeconds: 240,
        });
      });

      expect(await drawn.findByText("Five minutes of screen time left")).toBeTruthy();

      await runOut(cache);

      expect(await drawn.findByText("That’s it for today")).toBeTruthy();

      const more = { ...COUNTING, allowanceSeconds: 7200, leftSeconds: 4200 };

      jest.mocked(fetchScreenTime).mockResolvedValue(more);
      await act(() => {
        cache.setQueryData(screenTimeQueries.mine().queryKey, more);
      });

      await waitFor(() => {
        expect(drawn.queryByText("That’s it for today")).toBeNull();
      });
      expect(drawn.queryByText("Five minutes of screen time left")).toBeNull();
    });

    it("covers everything once the screen time is up, offering to switch profile", async () => {
      jest.mocked(fetchScreenTime).mockResolvedValue({
        ...FREE,
        state: "up",
        allowanceSeconds: 3600,
        usedSeconds: 3600,
        leftSeconds: 0,
      });

      const drawn = await render(
        around(<SignedIn litBy={null} onOut={jest.fn()} onElsewhere={jest.fn()} />),
      );

      expect(await drawn.findByText("That’s it for today")).toBeTruthy();
      expect(drawn.getByRole("button", { name: "Switch profile" })).toBeTruthy();
    });

    it("covers nothing for a profile whose time is not counted", async () => {
      const drawn = await render(
        around(<SignedIn litBy={null} onOut={jest.fn()} onElsewhere={jest.fn()} />),
      );

      await waitFor(() => {
        expect(drawn.getByLabelText("What to show")).toBeTruthy();
      });
      expect(drawn.queryByText("That’s it for today")).toBeNull();
    });

    it("says so as the last five minutes begin", async () => {
      const counting: ScreenTimeStanding = {
        ...FREE,
        state: "counting",
        allowanceSeconds: 3600,
        usedSeconds: 3000,
        leftSeconds: 600,
      };

      jest.mocked(fetchScreenTime).mockResolvedValue(counting);

      const cache = new QueryClient({ defaultOptions: { queries: { retry: false } } });
      const drawn = await render(
        <QueryClientProvider client={cache}>
          <SignedIn litBy={null} onOut={jest.fn()} onElsewhere={jest.fn()} />
        </QueryClientProvider>,
      );

      await waitFor(() => {
        expect(cache.getQueryData(screenTimeQueries.mine().queryKey)).toEqual(counting);
      });
      expect(drawn.queryByText("Five minutes of screen time left")).toBeNull();

      await act(() => {
        cache.setQueryData(screenTimeQueries.mine().queryKey, {
          ...counting,
          usedSeconds: 3360,
          leftSeconds: 240,
        });
      });

      expect(await drawn.findByText("Five minutes of screen time left")).toBeTruthy();
    });
  });
});
