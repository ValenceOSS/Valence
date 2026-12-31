import { render, userEvent } from "@testing-library/react-native";
import { installPlatform } from "@ValenceClient/platform/installPlatform";
import { aFakePlatform } from "@ValenceClient/testing/aFakePlatform";
import { CacheScope } from "@ValenceClient/testing/CacheScope";
import { fetchAlbum } from "@ValenceClient/music/fetchMusic";
import { aTrack } from "@ValenceClient/testing/aTrack";
import { anAlbum } from "@ValenceMobile/testing/anAlbum";
import { AnAlbum } from "@ValenceMobile/components/AnAlbum/AnAlbum";

jest.mock("@ValenceClient/music/fetchMusic", () => ({
  ...jest.requireActual<object>("@ValenceClient/music/fetchMusic"),
  fetchAlbum: jest.fn(),
}));

const mockServer = { hasCompilations: true };

jest.mock("@ValenceClient/about/useServerHas", () => ({
  useServerHas: (feature: string) =>
    feature === "music.compilations" ? mockServer.hasCompilations : false,
}));

beforeEach(() => {
  mockServer.hasCompilations = true;
  installPlatform(aFakePlatform());
});

describe("AnAlbum", () => {
  it("shows the album, its songs, and a way to its artist", async () => {
    jest.mocked(fetchAlbum).mockResolvedValue({ album: anAlbum(), tracks: [aTrack(1), aTrack(2)] });
    const onArtist = jest.fn();
    const drawn = await render(
      <AnAlbum albumId={anAlbum().id} onAlbum={jest.fn()} onArtist={onArtist} onBack={jest.fn()} />,
      { wrapper: CacheScope },
    );

    expect(await drawn.findByText("Even In Arcadia")).toBeTruthy();
    expect(drawn.getByText("Track 2")).toBeTruthy();
    expect(drawn.getByRole("button", { name: "Download" })).toBeTruthy();

    await userEvent.press(drawn.getByRole("button", { name: "Artist" }));

    expect(onArtist).toHaveBeenCalledWith(anAlbum().artist.id);
  });

  it("opens the compilations from a compilation, where the server lists them", async () => {
    jest
      .mocked(fetchAlbum)
      .mockResolvedValue({ album: { ...anAlbum(), isCompilation: true }, tracks: [aTrack(1)] });
    const onCompilations = jest.fn();
    const drawn = await render(
      <AnAlbum
        albumId={anAlbum().id}
        onAlbum={jest.fn()}
        onArtist={jest.fn()}
        onCompilations={onCompilations}
        onBack={jest.fn()}
      />,
      { wrapper: CacheScope },
    );

    await userEvent.press(await drawn.findByRole("button", { name: "Compilations" }));

    expect(onCompilations).toHaveBeenCalled();
  });

  it("opens the artist of a compilation where the server has no compilations page", async () => {
    mockServer.hasCompilations = false;
    jest
      .mocked(fetchAlbum)
      .mockResolvedValue({ album: { ...anAlbum(), isCompilation: true }, tracks: [aTrack(1)] });
    const drawn = await render(
      <AnAlbum
        albumId={anAlbum().id}
        onAlbum={jest.fn()}
        onArtist={jest.fn()}
        onCompilations={jest.fn()}
        onBack={jest.fn()}
      />,
      { wrapper: CacheScope },
    );

    expect(await drawn.findByRole("button", { name: "Artist" })).toBeTruthy();
    expect(drawn.queryByRole("button", { name: "Compilations" })).toBeNull();
  });

  it("says so where the album cannot be read", async () => {
    jest.mocked(fetchAlbum).mockRejectedValue(new Error("gone"));
    const drawn = await render(
      <AnAlbum albumId="gone" onAlbum={jest.fn()} onArtist={jest.fn()} onBack={jest.fn()} />,
      { wrapper: CacheScope },
    );

    expect(await drawn.findByText("Couldn’t load that album.")).toBeTruthy();
  });
});
