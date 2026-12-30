import { render, userEvent, waitFor } from "@testing-library/react-native";
import { installPlatform } from "@ValenceClient/platform/installPlatform";
import { aFakePlatform } from "@ValenceClient/testing/aFakePlatform";
import { CacheScope } from "@ValenceClient/testing/CacheScope";
import { aTrack } from "@ValenceClient/testing/aTrack";
import { fetchSongs } from "@ValenceClient/music/fetchSongs";
import { TheSongs } from "@ValenceMobile/components/TheLibrary/components/TheMusic/components/TheSongs/TheSongs";

jest.mock("@ValenceClient/music/fetchSongs");

const drawing = () =>
  render(
    <TheSongs header={null} onAlbum={jest.fn()} onArtist={jest.fn()} onPlaylist={jest.fn()} />,
    { wrapper: CacheScope },
  );

beforeEach(() => {
  installPlatform(aFakePlatform());
  jest.mocked(fetchSongs).mockReset();
});

describe("TheSongs", () => {
  it("lists every song with how many there are, and reads more near the end", async () => {
    jest
      .mocked(fetchSongs)
      .mockImplementation((_wanted, offset) =>
        Promise.resolve(
          offset === 0
            ? { tracks: [aTrack(1), aTrack(2)], total: 3, totalSeconds: 600 }
            : { tracks: [aTrack(3)], total: 3, totalSeconds: 600 },
        ),
      );

    const drawn = await drawing();

    expect(await drawn.findByText("3 songs · 10:00")).toBeTruthy();

    await waitFor(() => {
      expect(fetchSongs).toHaveBeenCalledWith(expect.anything(), 2, expect.any(Number));
    });
  });

  it("puts the songs in another order", async () => {
    jest.mocked(fetchSongs).mockResolvedValue({ tracks: [aTrack(1)], total: 1, totalSeconds: 60 });

    const drawn = await drawing();

    await userEvent.press(await drawn.findByText("Recently added"));

    await waitFor(() => {
      expect(fetchSongs).toHaveBeenCalledWith(
        expect.objectContaining({ sort: "added", order: "desc" }),
        0,
        expect.any(Number),
      );
    });
  });

  it("says so where there are no songs, or they could not be read", async () => {
    jest.mocked(fetchSongs).mockResolvedValue({ tracks: [], total: 0, totalSeconds: 0 });

    const empty = await drawing();

    expect(await empty.findByText("No music yet")).toBeTruthy();

    await empty.unmount();

    jest.mocked(fetchSongs).mockRejectedValue(new Error("down"));

    const broken = await drawing();

    expect(await broken.findByText("The songs could not be read.")).toBeTruthy();
  });

  it("sets a display name so devtools can identify it", () => {
    expect(TheSongs.displayName).toBe("TheSongs");
  });
});
