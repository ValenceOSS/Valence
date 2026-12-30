import { NO_PROFILE_CONTROLS } from "@ValenceContracts/constants/NO_PROFILE_CONTROLS";
import { viewingQueries } from "@ValenceClient/query/viewingQueries";
import { act, fireEvent, render, userEvent, waitFor } from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { aboutQueries } from "@ValenceClient/query/aboutQueries";
import { profileQueries } from "@ValenceClient/query/profileQueries";
import { requestsQueries } from "@ValenceClient/query/requestsQueries";
import { sessionQueries } from "@ValenceClient/query/sessionQueries";
import { pluginQueries } from "@ValenceClient/query/pluginQueries";
import { homeQueries } from "@ValenceClient/query/homeQueries";
import { libraryQueries } from "@ValenceClient/query/libraryQueries";
import { aLibrary } from "@ValenceClient/testing/aLibrary";
import { aViewing } from "@ValenceClient/testing/aViewing";
import { somePluginContributions } from "@ValenceClient/testing/somePluginContributions";
import { signOutHere } from "@ValenceTv/session/signOutHere";
import { Account } from "@ValenceTv/screens/Account/Account";
import { Alert, BackHandler, TVEventControl } from "react-native";
import type { View } from "react-native";
import type { Viewing } from "@ValenceContracts/schemas/Viewing";
import type { ServerFeature } from "@ValenceContracts/schemas/ServerFeature";
import { layOutTheRoom } from "@ValenceTv/testing/layOutTheRoom";
import type { ViewerProfile } from "@ValenceContracts/schemas/ViewerProfile";
import { DEFAULT_DISCORD_PRESENCE } from "@ValenceContracts/schemas/DiscordPresence";
import { PLUS_JAKARTA_SANS_AS_STORED } from "@ValenceContracts/schemas/LetterFont";

const mockFetchSession = jest.fn(() => new Promise<null>(() => undefined));

jest.mock("@ValenceClient/linking/useHasLinkedServers", () => ({
  useHasLinkedServers: jest.fn(() => true),
}));

jest.mock("@ValenceClient/session/auth", () => ({
  fetchSession: () => mockFetchSession(),
}));

const mockToTheDesktop = jest.fn();

const mockFocused = jest.fn<void, [string | undefined]>();

jest.mock("@ValenceTv/navigation/giveFocusTo", () => ({
  giveFocusTo: (view: { props?: { accessibilityLabel?: string } } | null | undefined) => {
    mockFocused(view?.props?.accessibilityLabel);
  },
}));

jest.mock("@ValenceTv/platform/toTheDesktopLayout", () => ({
  toTheDesktopLayout: () => mockToTheDesktop,
}));

jest.mock("@ValenceTv/session/signOutHere", () => ({
  signOutHere: jest.fn(() => Promise.resolve()),
}));

const USER = {
  id: "me",
  name: "Marques",
  email: "marques@example.com",
  emailVerified: true,
};

const JO: ViewerProfile = {
  id: "00000000-0000-4000-8000-000000000001",
  name: "Jo",
  colour: "#3a8ee8",
  avatar: { kind: "initial", font: PLUS_JAKARTA_SANS_AS_STORED },
  askStillWatchingAfter: 4,
  showsWhatIamWatching: false,
  discordPresence: DEFAULT_DISCORD_PRESENCE,
  prefersBestCopy: false,
  showsSeasonalRows: true,
  skipsIntros: false,
  showsOnScreen: true,
  language: null,
  isOwner: true,
  hasPin: false,
  ...NO_PROFILE_CONTROLS,
  mayRequest: true,
  createdAt: "2026-09-19T00:00:00.000Z",
  updatedAt: "2026-09-19T00:00:00.000Z",
};

const KEPT_FROM_SETTINGS: ViewerProfile = { ...JO, mayChangeSettings: false };

const A_CHILD: ViewerProfile = { ...JO, isKids: true };

const aCache = ({
  mayRequest,
  isDemo = false,
  features = [],
  watched = [],
}: {
  mayRequest: boolean;
  isDemo?: boolean;
  features?: ServerFeature[];
  watched?: Viewing[];
}): QueryClient => {
  const cache = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime: Infinity } },
  });

  cache.setQueryData(profileQueries.watching().queryKey, JO);
  cache.setQueryData(aboutQueries.server().queryKey, { commit: "abc123", features });
  cache.setQueryData(requestsQueries.availability().queryKey, {
    isEnabled: mayRequest,
    kinds: ["film", "series", "artist", "album", "book"],
  });
  cache.setQueryData(sessionQueries.permissions().queryKey, {
    permissions: ["requests.ask"],
    isAdministrator: false,
    isDemo,
  });
  cache.setQueryData(requestsQueries.mediaRequests().queryKey, []);
  cache.setQueryData(sessionQueries.who().queryKey, USER);
  cache.setQueryData(viewingQueries.history().queryKey, { pages: [watched], pageParams: [0] });

  return cache;
};

type Told = {
  onChangeServer?: () => void;
  onHistory?: () => void;
  onLanding?: (row: View | null) => void;
  onCoverTheBar?: (isCovering: boolean) => void;
  isShown?: boolean;
};

const anAccount = (cache: QueryClient, told: Told = {}) => (
  <QueryClientProvider client={cache}>
    <Account
      isShown={told.isShown ?? true}
      user={USER}
      onChangeServer={told.onChangeServer ?? jest.fn()}
      onHistory={told.onHistory ?? jest.fn()}
      onOpenCalendarEntry={jest.fn()}
      onOpenRequest={jest.fn()}
      onOpenNamed={jest.fn()}
      upTo={null}
      onLanding={told.onLanding ?? jest.fn()}
      onCoverTheBar={told.onCoverTheBar ?? jest.fn()}
    />
  </QueryClientProvider>
);

const drawAccount = (cache: QueryClient, told: Told = {}) => render(anAccount(cache, told));

const menu: { listening: Parameters<typeof BackHandler.addEventListener>[1][] } = {
  listening: [],
};

const pressMenu = async () => {
  await act(() => {
    menu.listening.at(-1)?.({ type: "hardwareBackPress", timeStamp: 0 });
  });
};

const aFrameGoesBy = async () => {
  await act(async () => {
    await new Promise((resolve) => {
      setTimeout(resolve, 50);
    });
  });
};

const NOTHING_WATCHED = "What you watch shows up here, so you can pick up where you left off.";

beforeEach(() => {
  jest.spyOn(global, "fetch").mockImplementation(() => new Promise(() => undefined));
  mockFetchSession.mockImplementation(() => new Promise<null>(() => undefined));
  mockFocused.mockClear();
  menu.listening = [];
  jest.spyOn(TVEventControl, "enableTVMenuKey").mockImplementation(() => undefined);
  jest.spyOn(TVEventControl, "disableTVMenuKey").mockImplementation(() => undefined);
  jest.spyOn(BackHandler, "addEventListener").mockImplementation((_type, handler) => {
    menu.listening.push(handler);

    return {
      remove: () => {
        menu.listening.splice(menu.listening.indexOf(handler), 1);
      },
    };
  });
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe("Account", () => {
  it("names who is watching, and which build this is", async () => {
    const drawn = await drawAccount(aCache({ mayRequest: false }));

    expect(drawn.getByText("Jo")).toBeTruthy();
    expect(drawn.getByText(/abc123/)).toBeTruthy();
  });

  it("tells whoever is on a shared demo account that it is one", async () => {
    const demo = await drawAccount(aCache({ mayRequest: false, isDemo: true }));

    expect(
      demo.getByText(
        "This is a shared demo account. Some settings are switched off, and anything you change is reset regularly.",
      ),
    ).toBeTruthy();

    const other = await drawAccount(aCache({ mayRequest: false }));

    expect(other.queryByText(/shared demo account/)).toBeNull();
  });

  it("lists requests and the release calendar only for somebody who may ask for things", async () => {
    const may = await drawAccount(aCache({ mayRequest: true }));

    expect(may.getByRole("button", { name: "Requests" })).toBeTruthy();
    expect(may.getByRole("button", { name: "Calendar" })).toBeTruthy();

    const mayNot = await drawAccount(aCache({ mayRequest: false }));

    expect(mayNot.queryByRole("button", { name: "Requests" })).toBeNull();
    expect(mayNot.queryByRole("button", { name: "Calendar" })).toBeNull();
  });

  it("lists no release calendar for a child profile", async () => {
    const cache = aCache({ mayRequest: true });

    cache.setQueryData(profileQueries.watching().queryKey, A_CHILD);
    const drawn = await drawAccount(cache);

    expect(drawn.getByRole("button", { name: "Requests" })).toBeTruthy();
    expect(drawn.queryByRole("button", { name: "Calendar" })).toBeNull();
  });

  it("shows the page of the first row beside the list at once, and hands that row to the bar", async () => {
    const onLanding = jest.fn<undefined, [View | null]>();
    const drawn = await drawAccount(aCache({ mayRequest: false }), { onLanding });

    expect(drawn.getByText(NOTHING_WATCHED)).toBeTruthy();
    expect(onLanding.mock.lastCall?.[0]?.props.accessibilityLabel).toBe("History");
  });

  it("builds a page as the remote lands on its row, keeping the one it left out of sight", async () => {
    const drawn = await drawAccount(aCache({ mayRequest: false }));

    expect(drawn.queryByRole("button", { name: /How far back to look/u })).toBeNull();

    await fireEvent(drawn.getByRole("button", { name: "Statistics" }), "focus");

    expect(drawn.getByRole("button", { name: "How far back to look, All time" })).toBeTruthy();
    expect(drawn.queryByText(NOTHING_WATCHED)).toBeNull();
    expect(drawn.getByText(NOTHING_WATCHED, { includeHiddenElements: true })).toBeTruthy();

    await fireEvent(drawn.getByRole("button", { name: "History" }), "focus");

    expect(drawn.getByText(NOTHING_WATCHED)).toBeTruthy();
    expect(drawn.queryByRole("button", { name: "How far back to look, All time" })).toBeNull();
  });

  it("says when somebody wants their whole watch history", async () => {
    const onHistory = jest.fn();
    const drawn = await drawAccount(aCache({ mayRequest: false, watched: [aViewing()] }), {
      onHistory,
    });

    await userEvent.press(drawn.getByRole("button", { name: "Watch history" }));

    expect(onHistory).toHaveBeenCalledTimes(1);
  });

  it("shows the icon and name of a row that acts, rather than a page, while the remote is on it", async () => {
    const drawn = await drawAccount(aCache({ mayRequest: false }));

    await fireEvent(drawn.getByRole("button", { name: "Sign out" }), "focus");

    expect(drawn.getAllByText("Sign out")).toHaveLength(2);
    expect(drawn.queryByText(NOTHING_WATCHED)).toBeNull();
  });

  it("says when somebody wants another server", async () => {
    const onChangeServer = jest.fn();
    const drawn = await drawAccount(aCache({ mayRequest: false }), { onChangeServer });

    await userEvent.press(drawn.getByRole("button", { name: "Change server" }));

    expect(onChangeServer).toHaveBeenCalledTimes(1);
  });

  it("asks before moving to the desktop layout, starting on staying put", async () => {
    mockToTheDesktop.mockClear();

    const asked = jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
    const drawn = await drawAccount(aCache({ mayRequest: false }));

    await userEvent.press(drawn.getByRole("button", { name: "Use the desktop layout" }));

    const [title, , answers = []] = asked.mock.calls.at(-1) ?? [];

    expect(title).toBe("Switch to the desktop layout?");
    expect(answers[0]).toEqual(
      expect.objectContaining({ text: "Stay on the TV layout", style: "cancel" }),
    );
    expect(mockToTheDesktop).not.toHaveBeenCalled();

    answers[1]?.onPress?.();

    expect(mockToTheDesktop).toHaveBeenCalledTimes(1);
  });

  it("opens a page’s list over the whole account, dimming the bar, and Menu closes it onto its row", async () => {
    const onCoverTheBar = jest.fn();
    const drawn = await drawAccount(aCache({ mayRequest: false }), { onCoverTheBar });

    await fireEvent(drawn.getByRole("button", { name: "Appearance" }), "focus");
    await userEvent.press(drawn.getByRole("button", { name: "Language, Same as this device" }));
    await layOutTheRoom(drawn);

    expect(drawn.getByRole("button", { name: "English" })).toBeTruthy();
    expect(onCoverTheBar).toHaveBeenLastCalledWith(true);

    await pressMenu();

    expect(drawn.queryByRole("button", { name: "English" })).toBeNull();
    expect(onCoverTheBar).toHaveBeenLastCalledWith(false);
    expect(mockFocused).toHaveBeenCalledWith("Language, Same as this device");
  });

  it("takes Menu back to a page’s row while the remote is in the page, and only then", async () => {
    const now = jest.spyOn(Date, "now").mockReturnValue(1_000);
    const drawn = await drawAccount(aCache({ mayRequest: false }));

    await fireEvent(drawn.getByRole("button", { name: "Statistics" }), "focus");

    expect(menu.listening).toHaveLength(0);

    await fireEvent(
      drawn.getByRole("button", { name: "How far back to look, All time" }),
      "focusCapture",
    );
    await pressMenu();

    expect(mockFocused).toHaveBeenLastCalledWith("Statistics");

    now.mockReturnValue(2_000);
    await fireEvent(
      drawn.getByRole("button", { name: "How far back to look, All time" }),
      "blurCapture",
    );
    await aFrameGoesBy();

    expect(menu.listening).toHaveLength(0);
  });

  it("keeps the remote in the page while it moves from row to row inside it", async () => {
    const now = jest.spyOn(Date, "now").mockReturnValue(1_000);
    const drawn = await drawAccount(aCache({ mayRequest: false }));
    const row = () => drawn.getByRole("button", { name: "How far back to look, All time" });

    await fireEvent(drawn.getByRole("button", { name: "Statistics" }), "focus");
    await fireEvent(row(), "focusCapture");
    now.mockReturnValue(2_000);
    await fireEvent(row(), "blurCapture");
    now.mockReturnValue(2_010);
    await fireEvent(row(), "focusCapture");
    await aFrameGoesBy();

    expect(menu.listening).toHaveLength(1);
  });

  it("reads its requests only while it is on the screen", async () => {
    const cache = aCache({ mayRequest: true });

    cache.removeQueries({ queryKey: requestsQueries.mediaRequests().queryKey });
    const drawn = await drawAccount(cache, { isShown: false });

    expect(cache.isFetching({ queryKey: requestsQueries.mediaRequests().queryKey })).toBe(0);

    await drawn.rerender(anAccount(cache, { isShown: true }));

    await waitFor(() => {
      expect(
        cache.isFetching({ queryKey: requestsQueries.mediaRequests().queryKey }),
      ).toBeGreaterThan(0);
    });
  });

  it("lists the home page only where there is something on it to choose", async () => {
    const plain = await drawAccount(aCache({ mayRequest: false }));

    expect(plain.queryByRole("button", { name: "Home page" })).toBeNull();

    const seasonal = await drawAccount(
      aCache({ mayRequest: false, features: ["library.seasonalFilms"] }),
    );

    expect(seasonal.getByRole("button", { name: "Home page" })).toBeTruthy();

    const bare = aCache({ mayRequest: false, features: ["home.leavesOut"] });

    bare.setQueryData(homeQueries.preferences().queryKey, {
      leftOutLibraryIds: [],
      leftOutGenres: [],
      leftOutSections: [],
    });
    bare.setQueryData(libraryQueries.all().queryKey, []);
    bare.setQueryData(libraryQueries.facets().queryKey, {
      genres: [],
      decades: [],
      maxRating: 0,
      audioLanguages: [],
      audioCodecs: [],
      audioChannels: [],
      occasions: [],
    });
    const nothingToChoose = await drawAccount(bare);

    expect(nothingToChoose.queryByRole("button", { name: "Home page" })).toBeNull();
  });

  it("opens the home page’s libraries over the account where the server keeps them", async () => {
    const cache = aCache({ mayRequest: false, features: ["home.leavesOut"] });

    cache.setQueryData(homeQueries.preferences().queryKey, {
      leftOutLibraryIds: [],
      leftOutGenres: [],
      leftOutSections: [],
    });
    cache.setQueryData(libraryQueries.all().queryKey, [aLibrary({ name: "Films" })]);
    cache.setQueryData(libraryQueries.facets().queryKey, {
      genres: ["Drama"],
      decades: [],
      maxRating: 0,
      audioLanguages: [],
      audioCodecs: [],
      audioChannels: [],
      occasions: [],
    });
    const drawn = await drawAccount(cache);

    await fireEvent(drawn.getByRole("button", { name: "Home page" }), "focus");
    await userEvent.press(drawn.getByRole("button", { name: "Libraries, All" }));
    await layOutTheRoom(drawn);

    expect(drawn.getByRole("button", { name: "Films" })).toBeTruthy();

    await userEvent.press(drawn.getByRole("button", { name: "Close" }));

    expect(drawn.queryByRole("button", { name: "Films" })).toBeNull();
    expect(mockFocused).toHaveBeenLastCalledWith("Libraries, All");
  });

  it("heads the preferences, each opening its page beside the list", async () => {
    const drawn = await drawAccount(aCache({ mayRequest: false }));

    expect(drawn.getByText("Preferences")).toBeTruthy();

    await fireEvent(drawn.getByRole("button", { name: "Playback" }), "focus");

    expect(
      drawn.getByRole("button", {
        name: "Ask if you’re still watching, How many episodes play in a row before Valence checks you’re there, 4 episodes",
      }),
    ).toBeTruthy();
  });

  it("offers no preferences to a profile the owner keeps from changing its settings", async () => {
    const cache = aCache({ mayRequest: false });

    cache.setQueryData(profileQueries.watching().queryKey, KEPT_FROM_SETTINGS);
    const drawn = await drawAccount(cache);

    expect(drawn.queryByText("Preferences")).toBeNull();
    expect(drawn.queryByRole("button", { name: "Appearance" })).toBeNull();
    expect(drawn.queryByRole("button", { name: "Playback" })).toBeNull();
    expect(drawn.getByRole("button", { name: "Sign out" })).toBeTruthy();
  });

  it("lets a preference’s page go once the owner keeps the profile from changing it", async () => {
    const cache = aCache({ mayRequest: false });
    const drawn = await drawAccount(cache);

    await fireEvent(drawn.getByRole("button", { name: "Appearance" }), "focus");

    expect(drawn.getByRole("button", { name: "Language, Same as this device" })).toBeTruthy();

    await act(() => {
      cache.setQueryData(profileQueries.watching().queryKey, KEPT_FROM_SETTINGS);
    });

    await waitFor(() => {
      expect(
        drawn.queryByRole("button", {
          name: "Language, Same as this device",
          includeHiddenElements: true,
        }),
      ).toBeNull();
    });
    expect(drawn.getByText(NOTHING_WATCHED)).toBeTruthy();
  });

  it("leaves the pages plugins add to an account to the web and the phone", async () => {
    const cache = aCache({ mayRequest: false });

    cache.setQueryData(pluginQueries.contributions().queryKey, somePluginContributions());
    const drawn = await drawAccount(cache);

    expect(drawn.queryByRole("button", { name: "Anime tracking, AniList" })).toBeNull();
  });

  it("signs this television out and forgets what it knew, so the next account never sees it", async () => {
    const cache = aCache({ mayRequest: false });
    const forgetting = jest.spyOn(cache, "removeQueries");
    const drawn = await drawAccount(cache);

    mockFetchSession.mockResolvedValue(null);
    jest.spyOn(global, "fetch").mockResolvedValue(new Response(null, { status: 401 }));
    await userEvent.press(drawn.getByRole("button", { name: "Sign out" }));

    expect(signOutHere).toHaveBeenCalledTimes(1);
    await waitFor(() => {
      expect(forgetting).toHaveBeenCalled();
    });
  });

  it("sets a display name so devtools can identify it", () => {
    expect(Account.displayName).toBe("Account");
  });
});
