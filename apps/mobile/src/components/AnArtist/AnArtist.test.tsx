import { fireEvent, render, userEvent } from "@testing-library/react-native";
import { installPlatform } from "@ValenceClient/platform/installPlatform";
import { aFakePlatform } from "@ValenceClient/testing/aFakePlatform";
import { CacheScope } from "@ValenceClient/testing/CacheScope";
import { fetchArtist } from "@ValenceClient/music/fetchMusic";
import { aTrack } from "@ValenceClient/testing/aTrack";
import { anAlbum } from "@ValenceMobile/testing/anAlbum";
import { anArtist } from "@ValenceMobile/testing/anArtist";
import { fetchArtistTopSongs } from "@ValenceClient/music/fetchArtistTopSongs";
import { AnArtist } from "@ValenceMobile/components/AnArtist/AnArtist";

jest.mock("@ValenceClient/music/fetchArtistTopSongs", () => ({
  fetchArtistTopSongs: jest.fn(() => Promise.resolve({ songs: [] })),
}));

jest.mock("@ValenceClient/music/fetchMusic", () => ({
  ...jest.requireActual<object>("@ValenceClient/music/fetchMusic"),
  fetchArtist: jest.fn(),
}));

beforeEach(() => {
  installPlatform(aFakePlatform());
});

describe("AnArtist", () => {
  it("shows the artist, their popular songs and their albums", async () => {
    jest.mocked(fetchArtist).mockResolvedValue({
      artist: anArtist(),
      albums: [anAlbum()],
      appearsOn: [],
      popular: [aTrack(1)],
    });
    const onAlbum = jest.fn();
    const drawn = await render(
      <AnArtist
        artistId={anArtist().id}
        onAlbum={onAlbum}
        onArtist={jest.fn()}
        onBack={jest.fn()}
      />,
      { wrapper: CacheScope },
    );

    expect(await drawn.findAllByText("Sleep Token")).not.toHaveLength(0);
    expect(drawn.getByText("Track 1")).toBeTruthy();

    await userEvent.press(drawn.getByText("Even In Arcadia"));

    expect(onAlbum).toHaveBeenCalledWith(anAlbum().id);
  });

  it("says a top song they lack that somebody asked for already is requested", async () => {
    jest.mocked(fetchArtist).mockResolvedValue({
      artist: anArtist(),
      albums: [],
      appearsOn: [],
      popular: [aTrack(1)],
    });
    jest.mocked(fetchArtistTopSongs).mockResolvedValueOnce({
      songs: [
        {
          title: "Caramel",
          album: "Even In Arcadia",
          seconds: 300,
          previewUrl: null,
          coverUrl: null,
          track: null,
          isRequested: true,
        },
      ],
    });

    const drawn = await render(
      <AnArtist
        artistId={anArtist().id}
        onAlbum={jest.fn()}
        onArtist={jest.fn()}
        onBack={jest.fn()}
      />,
      { wrapper: CacheScope },
    );

    expect(await drawn.findByText("Caramel")).toBeTruthy();
    expect(drawn.getByText("Requested")).toBeTruthy();
  });

  it("lists only their most played songs on Deezer, those not held able to be left out", async () => {
    jest.mocked(fetchArtist).mockResolvedValue({
      artist: anArtist(),
      albums: [],
      appearsOn: [],
      popular: [aTrack(1)],
    });
    jest.mocked(fetchArtistTopSongs).mockResolvedValueOnce({
      songs: [
        {
          title: "Caramel",
          album: "Even In Arcadia",
          seconds: 300,
          previewUrl: null,
          coverUrl: null,
          track: null,
        },
        {
          title: "Track 2",
          album: null,
          seconds: null,
          previewUrl: null,
          coverUrl: null,
          track: aTrack(2),
        },
      ],
    });

    const drawn = await render(
      <AnArtist
        artistId={anArtist().id}
        onAlbum={jest.fn()}
        onArtist={jest.fn()}
        onBack={jest.fn()}
      />,
      { wrapper: CacheScope },
    );

    expect(await drawn.findByText("Caramel")).toBeTruthy();
    expect(drawn.getByText("Track 2")).toBeTruthy();
    expect(drawn.queryByText("Track 1")).toBeNull();
    expect(fetchArtistTopSongs).toHaveBeenCalledWith("Sleep Token", expect.anything());

    await fireEvent(
      drawn.getByRole("switch", { name: "Only songs in your library" }),
      "valueChange",
      true,
    );

    expect(drawn.queryByText("Caramel")).toBeNull();
    expect(drawn.getByText("Track 2")).toBeTruthy();
  });
});
