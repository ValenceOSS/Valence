import { fireEvent, render } from "@testing-library/react-native";
import { aFakeHeldFiles } from "@ValenceClient/testing/aFakeHeldFiles";
import { installPlatform } from "@ValenceClient/platform/installPlatform";
import { aFakePlatform } from "@ValenceClient/testing/aFakePlatform";
import { CacheScope } from "@ValenceClient/testing/CacheScope";
import { fetchDownloads } from "@ValenceClient/downloads/fetchDownloads";
import { keptListeningOf } from "@ValenceClient/downloads/keptListeningOf";
import { forgetTheKeptListening } from "@ValenceClient/downloads/theKeptListening";
import { aTrack } from "@ValenceClient/testing/aTrack";
import { aFakeListeningFiles } from "@ValenceClient/testing/aFakeListeningFiles";
import { anAlbum } from "@ValenceMobile/testing/anAlbum";
import { keptAlready } from "@ValenceMobile/testing/keptAlready";
import { TheDownloads } from "@ValenceMobile/components/TheDownloads/TheDownloads";

jest.mock("@ValenceClient/downloads/fetchDownloads", () => ({
  ...jest.requireActual<object>("@ValenceClient/downloads/fetchDownloads"),
  fetchDownloads: jest.fn(),
}));

beforeEach(() => {
  forgetTheKeptListening();
});

describe("TheDownloads", () => {
  it("says so where nothing has been downloaded", async () => {
    installPlatform(aFakePlatform());
    jest.mocked(fetchDownloads).mockResolvedValue([]);
    const drawn = await render(<TheDownloads onWatch={jest.fn()} />, { wrapper: CacheScope });

    expect(drawn.getByText("Downloads")).toBeTruthy();
    expect(await drawn.findByText("Nothing downloaded yet")).toBeTruthy();
    expect(
      drawn.getByText(
        "Download a film, an album, a playlist or an audiobook from its page to have it offline.",
      ),
    ).toBeTruthy();
  });

  it("offers to try a failed download again, carrying on from where it got to", async () => {
    const files = aFakeHeldFiles([
      {
        downloadId: "00000000-0000-4000-8000-000000000001",
        mediaId: "00000000-0000-4000-8000-000000000002",
        seriesId: null,
        seriesTitle: null,
        title: "Arrival",
        quality: "original",
        durationSeconds: 6960,
        ofBytes: 4_000_000_000,
        state: "failed",
        bytes: 1_000_000_000,
        bytesPerSecond: null,
        failure: "The file couldn’t be fetched.",
        keptAt: "2026-10-01T00:00:00.000Z",
        hasPoster: false,
        hasStill: false,
        hasTrickplay: false,
      },
    ]);

    installPlatform(aFakePlatform({ held: files.held }));
    jest.mocked(fetchDownloads).mockResolvedValue([]);
    const drawn = await render(<TheDownloads onWatch={jest.fn()} />, { wrapper: CacheScope });

    await fireEvent.press(await drawn.findByLabelText("Try downloading Arrival again"));

    expect(files.paused).toEqual([["00000000-0000-4000-8000-000000000001", false]]);
  });

  describe("a programme’s page of its own", () => {
    const SEVERANCE = "00000000-0000-4000-8000-000000000020";

    const anEpisodeKept = () =>
      aFakeHeldFiles([
        {
          downloadId: "00000000-0000-4000-8000-000000000011",
          mediaId: "00000000-0000-4000-8000-000000000012",
          seriesId: SEVERANCE,
          seriesTitle: "Severance",
          title: "Good News About Hell",
          quality: "original",
          durationSeconds: 3300,
          ofBytes: 2_000_000_000,
          state: "here",
          bytes: 2_000_000_000,
          bytesPerSecond: null,
          failure: null,
          keptAt: "2026-10-01T00:00:00.000Z",
          hasPoster: false,
          hasStill: false,
          hasTrickplay: false,
        },
      ]);

    it("lists the episodes of that programme the phone keeps", async () => {
      installPlatform(aFakePlatform({ held: anEpisodeKept().held }));
      jest.mocked(fetchDownloads).mockResolvedValue([]);
      const drawn = await render(
        <TheDownloads onWatch={jest.fn()} kind="shows" show={SEVERANCE} />,
        { wrapper: CacheScope },
      );

      expect((await drawn.findAllByText(/Good News About Hell/u)).length).toBeGreaterThan(0);
      expect(drawn.queryByText("Nothing downloaded yet")).toBeNull();
    });

    it("says nothing is downloaded once none of its episodes are left", async () => {
      installPlatform(aFakePlatform({ held: anEpisodeKept().held }));
      jest.mocked(fetchDownloads).mockResolvedValue([]);
      const drawn = await render(
        <TheDownloads
          onWatch={jest.fn()}
          kind="shows"
          show="00000000-0000-4000-8000-000000000021"
        />,
        { wrapper: CacheScope },
      );

      expect(await drawn.findByText("Nothing downloaded yet")).toBeTruthy();
      expect(drawn.queryAllByText(/Good News About Hell/u)).toHaveLength(0);
    });
  });

  it("lists the music the phone keeps, and finds it by its name", async () => {
    const platform = aFakePlatform({ listeningFiles: aFakeListeningFiles().files });

    keptAlready(platform.store, [
      keptListeningOf({
        kind: "album",
        detail: { album: anAlbum(), tracks: [aTrack(1), aTrack(2)] },
        quality: "high",
      }),
    ]);
    installPlatform(platform);
    jest.mocked(fetchDownloads).mockResolvedValue([]);
    const drawn = await render(<TheDownloads onWatch={jest.fn()} />, { wrapper: CacheScope });

    expect(await drawn.findByText("Even In Arcadia")).toBeTruthy();
    expect(drawn.getByRole("button", { name: "Play Even In Arcadia" })).toBeTruthy();
    expect(drawn.queryByText("Nothing downloaded yet")).toBeNull();

    await drawn.rerender(<TheDownloads onWatch={jest.fn()} searchingFor="arcadia" />);

    expect(drawn.getByText("Even In Arcadia")).toBeTruthy();

    await drawn.rerender(<TheDownloads onWatch={jest.fn()} searchingFor="dune" />);

    expect(drawn.queryByText("Even In Arcadia")).toBeNull();
    expect(drawn.getByText("No downloads match that name.")).toBeTruthy();
  });
});
