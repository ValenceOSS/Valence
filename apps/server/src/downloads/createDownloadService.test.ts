import { describe, expect, it, vi } from "vitest";
import { aMigratedDatabase } from "@ValenceServer/db/aMigratedDatabase";
import { library, mediaItem, user, viewerProfile } from "@ValenceServer/db/Schema";
import { aMediaItemRow } from "@ValenceServer/testing/aMediaItemRow";
import { keepingProfile } from "@ValenceServer/downloads/keepingProfile";
import { createDownloadService } from "@ValenceServer/downloads/createDownloadService";
import type { MediaItem } from "@ValenceContracts/schemas/MediaItem";
import type { DownloadFile, Transcoder } from "@ValenceServer/transcoder/TranscoderClient";

const STARTING_THE_DATABASE_MS = 60_000;

const MEDIA_ID = "9c858901-8a57-4791-81fe-4c455b099bc9";

const FILM: MediaItem = {
  id: MEDIA_ID,
  title: "Arrival",
  year: 2016,
  container: "mp4",
  durationSeconds: 7200,
  videoCodec: "h264",
  videoRange: "SDR",
  videoBitDepth: 8,
  canCopySegments: true,
  videoIsInterlaced: false,
  width: 1920,
  height: 1080,
  bitrateKbps: 8000,
  audioStreams: [
    { index: 1, codec: "aac", channels: 2, language: "eng", isDefault: true, isAtmos: false },
  ],
  subtitleStreams: [],
};

const CAPABILITIES = {
  ffmpegVersion: "ffmpeg 9.0",
  probeVersion: 1,
  ffmpegSupported: true,
  encoders: [{ codec: "h264", encoder: "libx264", accel: "none", verified: true }],
  hardwareAccels: [],
  toneMapping: "zscale" as const,
  canBurnTextSubtitles: true,
  canBurnImageSubtitles: true,
  canWriteSubtitles: false,
  concurrentRenders: 0,
  chains: [],
  hardwareScalers: [],
  hardwareOverlays: [],
  hardwareToneMaps: [],
  rejected: [],
};

const preparing = (progress: number): DownloadFile => ({
  id: "a-rendition",
  isReady: false,
  progress,
  bytesPerSecond: 1000,
  file: "download.mp4",
  sizeBytes: null,
});

const FAILED: DownloadFile = {
  id: "a-rendition",
  isReady: false,
  progress: 0,
  bytesPerSecond: null,
  file: "download.mp4",
  sizeBytes: null,
  failure: "ffmpeg wrote no file",
};

const TWO_SOUNDTRACKS: MediaItem = {
  ...FILM,
  audioStreams: [
    { index: 1, codec: "eac3", channels: 6, language: "ita", isDefault: true, isAtmos: false },
    { index: 3, codec: "eac3", channels: 6, language: "eng", isDefault: false, isAtmos: false },
  ],
};

const READY: DownloadFile = {
  id: "a-rendition",
  isReady: true,
  progress: 100,
  bytesPerSecond: null,
  file: "download.mp4",
  sizeBytes: 5_000_000_000,
};

/**
 * A migrated database holding the profile that asks for downloads and the items it asks for.
 *
 * @param mediaIds - The items the library holds.
 * @returns The database.
 */
const aScratchDatabase = async (mediaIds: readonly string[]) => {
  const db = await aMigratedDatabase();

  await db.insert(user).values({ id: "an-account", name: "Ada", email: "ada@example.test" });
  await db
    .insert(viewerProfile)
    .values({ id: "a-profile", userId: "an-account", name: "Ada", colour: "red" });
  await db.insert(library).values({ id: "films", name: "Films", kind: "movies", path: "/films" });
  await db.insert(mediaItem).values(mediaIds.map((id) => aMediaItemRow(id, "films")));

  return db;
};

/**
 * The download service over a scratch database, a library holding one film, and a media service
 * whose answers each test chooses.
 *
 * @param answers - What the media service says to each request, in order.
 * @param film - The one film the library holds.
 * @param defaultAudioLanguage - The language its library prefers.
 * @param sizeBytes - How large the film's file is.
 * @param laterEpisodes - Further episodes of the same programme, by id, and how large each file is.
 * @returns The service and the media service's fake.
 */
const build = async (
  answers: DownloadFile[],
  film: MediaItem = FILM,
  defaultAudioLanguage: string | null = null,
  sizeBytes = 7_000_000_000,
  laterEpisodes: Record<string, number> = {},
) => {
  const requestDownload = vi.fn<Transcoder["requestDownload"]>();

  for (const answer of answers) {
    requestDownload.mockResolvedValueOnce(answer);
  }

  const transcoder = {
    requestDownload,
    readDownloadFile: vi.fn<Transcoder["readDownloadFile"]>(() => Promise.resolve(null)),
    forgetDownload: vi.fn<Transcoder["forgetDownload"]>(() => Promise.resolve(true)),
    stopDownload: vi.fn<Transcoder["stopDownload"]>(() => Promise.resolve(true)),
  };
  const service = createDownloadService({
    db: await aScratchDatabase([MEDIA_ID, ...Object.keys(laterEpisodes)]),
    transcoder,
    capabilities: () => Promise.resolve(CAPABILITIES),
    media: {
      findForPlayback: (mediaId) => {
        const size = mediaId === MEDIA_ID ? sizeBytes : laterEpisodes[mediaId];

        return Promise.resolve(
          size === undefined
            ? null
            : {
                item: film,
                path: "/films/Arrival.mp4",
                sizeBytes: size,
                generation: 1,
                defaultAudioLanguage,
              },
        );
      },
      titleOf: (mediaId) => Promise.resolve(mediaId === MEDIA_ID ? "Arrival" : null),
      episodesOf: () =>
        Promise.resolve(
          Object.keys(laterEpisodes).length === 0
            ? []
            : [MEDIA_ID, ...Object.keys(laterEpisodes)].map((id) => ({ id, title: "Arrival" })),
        ),
      seriesOf: () => Promise.resolve(null),
      keepingProfile,
    },
  });

  return { service, transcoder };
};

describe("createDownloadService", { timeout: STARTING_THE_DATABASE_MS }, () => {
  it("remembers which device asked", async () => {
    const { service } = await build([preparing(0)]);

    const asked = await service.ask("a-profile", "a-laptop", MEDIA_ID, "original", []);

    expect(asked).toMatchObject({ state: "preparing", askedFrom: "a-laptop" });
  });

  it("follows a file as it is prepared, and says when it is ready and whose it is", async () => {
    const { service } = await build([preparing(0), preparing(40), READY]);

    await service.ask("a-profile", "a-laptop", MEDIA_ID, "original", []);

    const partWay = await service.follow();

    expect(partWay).toHaveLength(1);
    expect(partWay[0]).toMatchObject({
      profileId: "a-profile",
      accountId: "an-account",
      isNowReady: false,
      download: { state: "preparing", progress: 0.4 },
    });

    const done = await service.follow();

    expect(done[0]).toMatchObject({
      isNowReady: true,
      download: { state: "ready", sizeBytes: 5_000_000_000, askedFrom: "a-laptop" },
    });
    expect((await service.list("a-profile"))[0]?.state).toBe("ready");
  });

  it("says nothing about a file that has not moved since it was last asked about", async () => {
    const { service } = await build([preparing(10), preparing(10)]);

    await service.ask("a-profile", "a-laptop", MEDIA_ID, "original", []);

    await expect(service.follow()).resolves.toEqual([]);
  });

  it("leaves nothing more to follow once everything is ready", async () => {
    const { service, transcoder } = await build([READY]);

    await service.ask("a-profile", "a-laptop", MEDIA_ID, "original", []);
    transcoder.requestDownload.mockClear();

    await expect(service.follow()).resolves.toEqual([]);
    expect(transcoder.requestDownload).not.toHaveBeenCalled();
  });

  it("keeps preparing, rather than failing, when the media service is briefly away", async () => {
    const { service, transcoder } = await build([preparing(10)]);

    await service.ask("a-profile", "a-laptop", MEDIA_ID, "original", []);
    transcoder.requestDownload.mockRejectedValueOnce(new Error("connection refused"));

    await expect(service.follow()).resolves.toEqual([]);
    expect((await service.list("a-profile"))[0]?.state).toBe("preparing");
  });

  it("holds a film for a device once however often it is held, and lets it go", async () => {
    const { service } = await build([]);

    await service.hold("a-profile", "a-laptop", MEDIA_ID, "original");
    await service.hold("a-profile", "a-laptop", MEDIA_ID, "original");

    await expect(service.held("a-profile")).resolves.toMatchObject([
      { mediaId: MEDIA_ID, quality: "original" },
    ]);

    await service.release("a-profile", "a-laptop", MEDIA_ID, "original");

    await expect(service.held("a-profile")).resolves.toEqual([]);
  });

  it("hands back the download as it now stands each time it is asked for again", async () => {
    const { service } = await build([preparing(10), READY]);
    const first = await service.ask("a-profile", "a-laptop", MEDIA_ID, "original", []);
    const again = await service.ask("a-profile", "a-phone", MEDIA_ID, "original", []);

    expect(again).toMatchObject({ id: first?.id, state: "ready" });
  });

  it("clears out what was ready before the cutoff, and deletes the file nobody else points at", async () => {
    const { service, transcoder } = await build([READY]);

    await service.ask("a-profile", "a-laptop", MEDIA_ID, "original", []);

    await expect(service.clearOutBefore(new Date(Date.now() + 60_000))).resolves.toBe(1);
    await expect(service.list("a-profile")).resolves.toEqual([]);
    expect(transcoder.forgetDownload).toHaveBeenCalledWith("a-rendition");
  });

  it("asks the media service to delete nothing for a download it refused to start", async () => {
    const { service, transcoder } = await build([]);

    transcoder.requestDownload.mockRejectedValue(new Error("no room"));

    const refused = await service.ask("a-profile", "a-laptop", MEDIA_ID, "original", []);

    expect(refused).toMatchObject({ state: "failed" });

    await service.forget("a-profile", refused?.id ?? "");
    await service.ask("a-profile", "a-laptop", MEDIA_ID, "original", []);
    await expect(service.clearOutBefore(new Date(Date.now() + 60_000))).resolves.toBe(1);
    expect(transcoder.forgetDownload).not.toHaveBeenCalled();
  });

  it("leaves what is still being prepared, and what was asked for since the cutoff", async () => {
    const { service, transcoder } = await build([preparing(10), READY]);

    await service.ask("a-profile", "a-laptop", MEDIA_ID, "original", []);

    await expect(service.clearOutBefore(new Date(Date.now() + 60_000))).resolves.toBe(0);
    await expect(service.clearOutBefore(new Date(Date.now() - 60_000))).resolves.toBe(0);
    expect(transcoder.forgetDownload).not.toHaveBeenCalled();
  });

  it("says how long a file being prepared has left, once the media service can tell", async () => {
    const { service } = await build([preparing(10), { ...preparing(30), secondsLeft: 420 }]);

    await service.ask("a-profile", "a-laptop", MEDIA_ID, "original", []);
    await service.follow();

    expect((await service.list("a-profile"))[0]).toMatchObject({ progress: 0.3, secondsLeft: 420 });
  });

  it("calls a download failed once the media service says it could not prepare it", async () => {
    const { service } = await build([preparing(10), FAILED]);

    await service.ask("a-profile", "a-laptop", MEDIA_ID, "original", []);

    const [failed] = await service.follow();

    expect(failed).toMatchObject({
      problem: "ffmpeg wrote no file",
      download: { state: "failed" },
    });
    await expect(service.follow()).resolves.toEqual([]);
  });

  it("tries again when asked for something whose last attempt failed", async () => {
    const { service, transcoder } = await build([FAILED, preparing(0)]);

    const asked = await service.ask("a-profile", "a-laptop", MEDIA_ID, "original", []);

    expect(asked?.state).toBe("preparing");
    expect(transcoder.requestDownload).toHaveBeenCalledTimes(2);
  });

  it.each([
    [null, 1],
    ["eng", 3],
  ])(
    "carries the soundtrack playback would, for a library preferring %s",
    async (language, index) => {
      const { service, transcoder } = await build([preparing(0)], TWO_SOUNDTRACKS, language);

      await service.ask("a-profile", "a-laptop", MEDIA_ID, "original", []);

      expect(transcoder.requestDownload.mock.calls[0]?.[0].audioStreamIndexes).toEqual([index]);
    },
  );

  it("finds one download by itself, whoever asked for it", async () => {
    const { service } = await build([preparing(10)]);
    const asked = await service.ask("a-profile", "a-laptop", MEDIA_ID, "original", []);

    await expect(service.find(asked?.id ?? "")).resolves.toMatchObject({ title: "Arrival" });
    await expect(service.find("00000000-0000-4000-8000-000000000000")).resolves.toBeNull();
  });

  it("lists without asking the media service anything", async () => {
    const { service, transcoder } = await build([preparing(10)]);

    await service.ask("a-profile", "a-laptop", MEDIA_ID, "original", []);
    transcoder.requestDownload.mockClear();

    await service.list("a-profile");

    expect(transcoder.requestDownload).not.toHaveBeenCalled();
  });

  it("keeps who asked first when it is carried on from a pause", async () => {
    const { service } = await build([preparing(10), preparing(10)]);
    const asked = await service.ask("a-profile", "a-laptop", MEDIA_ID, "original", []);

    await service.pause("a-profile", asked?.id ?? "");
    await service.resume("a-profile", asked?.id ?? "");

    expect((await service.list("a-profile"))[0]).toMatchObject({
      state: "preparing",
      askedFrom: "a-laptop",
    });
  });
});

describe("what a download is offered at", { timeout: STARTING_THE_DATABASE_MS }, () => {
  const AN_EPISODE: MediaItem = {
    ...FILM,
    title: "My Two Dads",
    videoCodec: "hevc",
    bitrateKbps: 1520,
    durationSeconds: 2253,
  };

  it("says a smaller picture would come out bigger than the file itself, and saves nothing", async () => {
    const { service } = await build([], AN_EPISODE, null, 380_000_000);

    const offer = await service.offer(MEDIA_ID, keepingProfile());
    const at720 = offer?.options.find((option) => option.quality === "720p");

    expect(at720?.comparison).toBe("bigger than the original");
    expect(at720?.savesSpace).toBe(false);
  });

  it("says one that would be smaller only by a sliver is about the same size", async () => {
    const { service } = await build([], AN_EPISODE, null, 429_000_000);

    const offer = await service.offer(MEDIA_ID, keepingProfile());
    const at720 = offer?.options.find((option) => option.quality === "720p");

    expect(at720?.comparison).toBe("about the same size as the original");
    expect(at720?.savesSpace).toBe(false);
  });

  it("still lets the original and a picture that is really smaller be chosen", async () => {
    const { service } = await build([], AN_EPISODE, null, 429_000_000);

    const offer = await service.offer(MEDIA_ID, keepingProfile());

    expect(offer?.options.find((option) => option.quality === "original")?.savesSpace).toBe(true);
    expect(offer?.options.find((option) => option.quality === "480p")?.savesSpace).toBe(true);
  });

  it("prices what it does offer from the encode it would really be, scaled from the source", async () => {
    const { service } = await build([], AN_EPISODE, null, 429_000_000);

    const offer = await service.offer(MEDIA_ID, keepingProfile());
    const at480 = offer?.options.find((option) => option.quality === "480p");

    expect(at480?.bytes).toBe(Math.round(((656 + 128) * 1000 * 2253) / 8));
    expect(at480?.comparison).toBe("about half the size of the original");
  });

  it("lets a season be had smaller where the size of one episode is not known", async () => {
    const { service } = await build([], AN_EPISODE, null, 380_000_000, { "episode-2": 0 });

    const offer = await service.offerSeries("a-series", keepingProfile(), undefined);
    const at720 = offer?.options.find((option) => option.quality === "720p");

    expect(offer?.episodes).toBe(2);
    expect(at720?.comparison).toBeNull();
    expect(at720?.savesSpace).toBe(true);
  });

  it("says a season would come out no smaller, where every episode is known", async () => {
    const { service } = await build([], AN_EPISODE, null, 380_000_000, {
      "episode-2": 380_000_000,
    });

    const offer = await service.offerSeries("a-series", keepingProfile(), undefined);
    const at720 = offer?.options.find((option) => option.quality === "720p");

    expect(at720?.comparison).toBe("bigger than the original");
    expect(at720?.savesSpace).toBe(false);
  });

  it.each([
    ["dts", "ac3", true],
    ["ac3", "aac", true],
    ["aac", "ac3", false],
  ] as const)(
    "goes by the file it would make, not what a phone can stream, for %s beside %s",
    async (own, beside, isConverted) => {
      const { service } = await build([], {
        ...FILM,
        audioStreams: [
          { index: 1, codec: own, channels: 6, language: "eng", isDefault: true, isAtmos: false },
          {
            index: 2,
            codec: beside,
            channels: 6,
            language: "eng",
            isDefault: false,
            isAtmos: false,
          },
        ],
      });

      const offer = await service.offer(MEDIA_ID, {
        ...keepingProfile(),
        prefersUntouchedSound: true,
        directPlayProfiles: [
          { container: "mp4", videoCodecs: ["h264", "hevc"], audioCodecs: ["aac", "ac3", "eac3"] },
        ],
      });

      expect(offer?.options.find((option) => option.quality === "original")?.wouldTranscode).toBe(
        isConverted,
      );
    },
  );

  it("still offers a smaller picture of a film that has room to lose", async () => {
    const { service } = await build([]);

    const offer = await service.offer(MEDIA_ID, keepingProfile());
    const at720 = offer?.options.find((option) => option.quality === "720p");

    expect(at720?.bytes).toBe(((2500 + 192) * 1000 * 7200) / 8);
    expect(at720?.comparison).toBe("about a third of the original");
  });
});
