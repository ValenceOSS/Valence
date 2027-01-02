import { render, userEvent } from "@testing-library/react-native";
import { installPlatform } from "@ValenceClient/platform/installPlatform";
import { aFakePlatform } from "@ValenceClient/testing/aFakePlatform";
import { CacheScope } from "@ValenceClient/testing/CacheScope";
import { fetchAlbums, fetchArtists, fetchLiked } from "@ValenceClient/music/fetchMusic";
import { fetchPlaylists } from "@ValenceClient/music/fetchPlaylists";
import { fetchMixes } from "@ValenceClient/music/fetchMixes";
import { fetchListening } from "@ValenceClient/books/fetchListening";
import { fetchAudiobookDiscovery } from "@ValenceClient/books/fetchAudiobookDiscovery";
import { useEveryBook } from "@ValenceClient/books/useEveryBook";
import { useStockedKinds } from "@ValenceClient/library/useStockedKinds";
import { anAudiobook } from "@ValenceClient/testing/anAudiobook";
import { anAlbum } from "@ValenceMobile/testing/anAlbum";
import { aPlaylist } from "@ValenceMobile/testing/aPlaylist";
import { useIsWatchingKids } from "@ValenceClient/profiles/useIsWatchingKids";
import { TheMusic } from "@ValenceMobile/components/TheLibrary/components/TheMusic/TheMusic";

jest.mock("@ValenceClient/music/fetchMusic", () => ({
  ...jest.requireActual<object>("@ValenceClient/music/fetchMusic"),
  fetchAlbums: jest.fn(),
  fetchArtists: jest.fn(),
  fetchLiked: jest.fn(),
}));
jest.mock("@ValenceClient/music/fetchPlaylists");
jest.mock("@ValenceClient/music/fetchMixes");
jest.mock("@ValenceClient/books/fetchListening");
jest.mock("@ValenceClient/books/fetchAudiobookDiscovery");
jest.mock("@ValenceClient/books/useEveryBook", () => ({ useEveryBook: jest.fn() }));
jest.mock("@ValenceClient/library/useStockedKinds", () => ({ useStockedKinds: jest.fn() }));
jest.mock("@ValenceClient/profiles/useIsWatchingKids", () => ({
  useIsWatchingKids: jest.fn(() => false),
}));

const mockServer = { hasCompilations: false };

jest.mock("@ValenceClient/about/useServerHas", () => ({
  useServerHas: (feature: string) =>
    feature === "music.compilations" ? mockServer.hasCompilations : false,
}));

beforeEach(() => {
  jest.clearAllMocks();
  mockServer.hasCompilations = false;
  jest.mocked(useIsWatchingKids).mockReturnValue(false);
  installPlatform(aFakePlatform());
  jest.mocked(fetchAlbums).mockResolvedValue([anAlbum()]);
  jest.mocked(fetchArtists).mockResolvedValue([]);
  jest.mocked(fetchLiked).mockResolvedValue([]);
  jest.mocked(fetchPlaylists).mockResolvedValue([aPlaylist()]);
  jest.mocked(fetchMixes).mockResolvedValue([]);
  jest.mocked(fetchListening).mockResolvedValue([]);
  jest.mocked(fetchAudiobookDiscovery).mockResolvedValue({ shelves: [] });
  jest.mocked(useEveryBook).mockReturnValue({ books: [], isPending: false });
  jest.mocked(useStockedKinds).mockReturnValue(null);
});

const theFirst = <T,>(found: T[]): T => {
  const [first] = found;

  if (first === undefined) {
    throw new Error("Nothing was found.");
  }

  return first;
};

/**
 * Draws the audio tab with nothing listening.
 *
 * @returns What was drawn.
 */
const theTab = () =>
  render(
    <TheMusic
      header={null}
      onAlbum={jest.fn()}
      onArtist={jest.fn()}
      onPlaylist={jest.fn()}
      onLiked={jest.fn()}
      onMix={jest.fn()}
      onAllAlbums={jest.fn()}
      onAllArtists={jest.fn()}
      onBook={jest.fn()}
      onPodcast={jest.fn()}
      onAsk={jest.fn()}
    />,
    { wrapper: CacheScope },
  );

describe("TheMusic", () => {
  it("offers podcasts among its parts", async () => {
    const drawn = await theTab();

    expect(drawn.getAllByText("Podcasts").length).toBeGreaterThan(0);
  });

  it("offers a kids’ profile no podcasts", async () => {
    jest.mocked(useIsWatchingKids).mockReturnValue(true);

    const drawn = await theTab();

    expect(drawn.getAllByText("Playlists").length).toBeGreaterThan(0);
    expect(drawn.queryByText("Podcasts")).toBeNull();
  });

  it("offers liked songs, this profile’s playlists, and what was added lately", async () => {
    const onLiked = jest.fn();
    const onPlaylist = jest.fn();
    const onAlbum = jest.fn();
    const drawn = await render(
      <TheMusic
        header={null}
        onAlbum={onAlbum}
        onArtist={jest.fn()}
        onPlaylist={onPlaylist}
        onLiked={onLiked}
        onMix={jest.fn()}
        onAllAlbums={jest.fn()}
        onAllArtists={jest.fn()}
        onBook={jest.fn()}
        onPodcast={jest.fn()}
        onAsk={jest.fn()}
      />,
      { wrapper: CacheScope },
    );

    await drawn.findAllByText("Road trip");
    await userEvent.press(theFirst(drawn.getAllByText("Road trip")));
    await userEvent.press(theFirst(drawn.getAllByText("Liked songs")));
    await userEvent.press(theFirst(drawn.getAllByText("Even In Arcadia")));

    expect(onPlaylist).toHaveBeenCalledWith(aPlaylist().id);
    expect(onLiked).toHaveBeenCalled();
    expect(onAlbum).toHaveBeenCalledWith(anAlbum().id);
  });

  it("offers the compilations on a shelf of their own, where the server lists them", async () => {
    mockServer.hasCompilations = true;
    const onAllCompilations = jest.fn();
    const drawn = await render(
      <TheMusic
        header={null}
        onAlbum={jest.fn()}
        onArtist={jest.fn()}
        onPlaylist={jest.fn()}
        onLiked={jest.fn()}
        onMix={jest.fn()}
        onAllAlbums={jest.fn()}
        onAllArtists={jest.fn()}
        onAllCompilations={onAllCompilations}
        onBook={jest.fn()}
        onPodcast={jest.fn()}
        onAsk={jest.fn()}
      />,
      { wrapper: CacheScope },
    );

    expect(await drawn.findByText("Compilations")).toBeTruthy();
    expect(fetchAlbums).toHaveBeenCalledWith("recent", expect.any(Number), 0, true);
  });

  it("offers no compilations shelf where the server does not list them", async () => {
    const drawn = await render(
      <TheMusic
        header={null}
        onAlbum={jest.fn()}
        onArtist={jest.fn()}
        onPlaylist={jest.fn()}
        onLiked={jest.fn()}
        onMix={jest.fn()}
        onAllAlbums={jest.fn()}
        onAllArtists={jest.fn()}
        onAllCompilations={jest.fn()}
        onBook={jest.fn()}
        onPodcast={jest.fn()}
        onAsk={jest.fn()}
      />,
      { wrapper: CacheScope },
    );

    await drawn.findAllByText("Road trip");

    expect(drawn.queryByText("Compilations")).toBeNull();
    expect(fetchAlbums).not.toHaveBeenCalledWith("recent", expect.any(Number), 0, true);
  });

  it("offers the mixes of the genres and decades this profile plays, under Your top mixes", async () => {
    jest.mocked(fetchMixes).mockResolvedValue([
      {
        id: "decade-2020",
        kind: "decade",
        title: "2020s Mix",
        detail: "Music from the 2020s",
        trackCount: 30,
        coverAlbumIds: [],
        coverUrls: [],
        faces: [],
      },
    ]);
    const onMix = jest.fn();
    const drawn = await render(
      <TheMusic
        header={null}
        onAlbum={jest.fn()}
        onArtist={jest.fn()}
        onPlaylist={jest.fn()}
        onLiked={jest.fn()}
        onMix={onMix}
        onAllAlbums={jest.fn()}
        onAllArtists={jest.fn()}
        onBook={jest.fn()}
        onPodcast={jest.fn()}
        onAsk={jest.fn()}
      />,
      { wrapper: CacheScope },
    );

    expect(await drawn.findByText("Top mixes from your library")).toBeTruthy();

    await userEvent.press(drawn.getByText("2020s Mix"));

    expect(onMix).toHaveBeenCalledWith("decade-2020");
  });

  it("opens the audiobooks section by default when a server has only audiobooks", async () => {
    const { book } = anAudiobook();

    jest.mocked(fetchAlbums).mockResolvedValue([]);
    jest.mocked(fetchPlaylists).mockResolvedValue([]);
    jest.mocked(useEveryBook).mockReturnValue({ books: [book], isPending: false });
    jest.mocked(useStockedKinds).mockReturnValue({
      films: false,
      shows: false,
      books: false,
      audiobooks: true,
      music: false,
    });

    const drawn = await theTab();

    expect(await drawn.findByText("Red Rising")).toBeTruthy();
    expect(drawn.queryByText("No music yet")).toBeNull();
  });
});
