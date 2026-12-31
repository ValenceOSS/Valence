import { followPlace } from "@ValenceScreens/playback/followPlace";
import { describe, expect, it, vi } from "vitest";
import {
  attachShaka,
  deliveredFormat,
  faultFrom,
  CRITICAL,
} from "@ValenceScreens/playback/attachShaka";
import type {
  ShakaModule,
  ShakaPlayer,
  ShakaStats,
  ShakaVariant,
} from "@ValenceScreens/playback/attachShaka";

type Engine = {
  module: ShakaModule;
  player: ShakaPlayer;
  raise: (detail: object) => void;
  recover: () => void;
};

const engine = (): Engine => {
  const listeners: { name: string; listener: (event: Event) => void }[] = [];
  const configured = vi.fn();

  const player: ShakaPlayer = {
    attach: vi.fn().mockResolvedValue(undefined),
    load: vi.fn().mockResolvedValue(undefined),
    destroy: vi.fn().mockResolvedValue(undefined),
    configure: configured,
    addEventListener: (name, listener) => {
      listeners.push({ name, listener });
    },
  };

  return {
    module: {
      polyfill: { installAll: vi.fn() },
      Player: class {
        attach = player.attach;
        load = player.load;
        destroy = player.destroy;
        configure = configured;
        addEventListener = (name: string, listener: (event: Event) => void) => {
          player.addEventListener?.(name, listener);
        };
      },
    },
    player,
    raise: (detail) => {
      const event = new Event("error");

      Object.defineProperty(event, "detail", { value: detail });

      for (const { name, listener } of listeners) {
        if (name === "error") {
          listener(event);
        }
      }
    },
    recover: () => {
      for (const { name, listener } of listeners) {
        if (name === "mediasourcerecovered") {
          listener(new Event(name));
        }
      }
    },
  };
};

const element = (): HTMLVideoElement => document.createElement("video");

const bufferedTo = (seconds: number | null): HTMLVideoElement => {
  const video = element();

  Object.defineProperty(video, "buffered", {
    configurable: true,
    get: () => (seconds === null ? { length: 0, end: () => 0 } : { length: 1, end: () => seconds }),
  });

  return video;
};

const reporting = (
  readings: ShakaStats[],
  tracks: ShakaVariant[] = [],
): { module: ShakaModule; player: ShakaPlayer } => {
  const made = engine();
  let at = 0;

  const getStats = (): ShakaStats => readings[Math.min(at++, readings.length - 1)] ?? {};

  const getVariantTracks = (): ShakaVariant[] => tracks;

  const player: ShakaPlayer = { ...made.player, getStats, getVariantTracks };

  return {
    module: {
      polyfill: made.module.polyfill,
      Player: class {
        attach = player.attach;
        load = player.load;
        destroy = player.destroy;
        getStats = getStats;
        getVariantTracks = getVariantTracks;
        addEventListener = (name: string, listener: (event: Event) => void) => {
          made.player.addEventListener?.(name, listener);
        };
      },
    },
    player,
  };
};

describe("faultFrom", () => {
  it("reads what the engine reported", () => {
    const event = new Event("error");

    Object.defineProperty(event, "detail", {
      value: { severity: 2, category: 3, code: 3016 },
    });

    expect(faultFrom(event)).toEqual({ severity: 2, category: 3, code: 3016, httpStatus: null });
  });

  it("has nothing to report for an event carrying no error", () => {
    expect(faultFrom(new Event("error"))).toBeNull();
  });
});

describe("attachShaka", () => {
  it("reports a failure the engine raises after loading rather than by rejecting", async () => {
    const { module, raise } = engine();
    const onFault = vi.fn();

    await attachShaka({
      element: element(),
      manifestUrl: "/sessions/abc/index.m3u8",
      onFault,
      loadShaka: () => Promise.resolve(module),
    });

    raise({ severity: CRITICAL, category: 3, code: 3016 });

    expect(onFault).toHaveBeenCalledWith(
      {
        severity: CRITICAL,
        category: 3,
        code: 3016,
        httpStatus: null,
      },
      0,
    );
  });

  it("says with a failure where the element last had a picture, not where an emptied one reads", async () => {
    const { module, raise } = engine();
    const onFault = vi.fn();
    const video = element();

    await attachShaka({
      element: video,
      manifestUrl: "/sessions/abc/index.m3u8",
      startSeconds: 4,
      onFault,
      loadShaka: () => Promise.resolve(module),
    });

    Object.defineProperty(video, "readyState", { configurable: true, value: 4 });
    video.currentTime = 1717;
    video.dispatchEvent(new Event("timeupdate"));
    Object.defineProperty(video, "readyState", { configurable: true, value: 0 });
    video.currentTime = 0;
    raise({ severity: CRITICAL, category: 1, code: 1003 });

    expect(onFault).toHaveBeenCalledWith(expect.objectContaining({ code: 1003 }), 1717);
  });

  it("says with a failure where it last had a picture where a buffer it refused emptied it first", async () => {
    const { module, raise } = engine();
    const onFault = vi.fn();
    const video = element();

    await attachShaka({
      element: video,
      manifestUrl: "/sessions/abc/index.m3u8",
      startSeconds: 4,
      onFault,
      loadShaka: () => Promise.resolve(module),
    });

    Object.defineProperty(video, "readyState", { configurable: true, value: 4 });
    video.currentTime = 1657;
    video.dispatchEvent(new Event("timeupdate"));
    video.currentTime = 0;
    video.dispatchEvent(new Event("timeupdate"));
    video.dispatchEvent(new Event("emptied"));
    video.dispatchEvent(new Event("seeking"));
    video.currentTime = 0.04;
    video.dispatchEvent(new Event("timeupdate"));
    raise({ severity: CRITICAL, category: 3, code: 3014 });

    expect(onFault).toHaveBeenCalledWith(expect.objectContaining({ code: 3014 }), 1657);
  });

  it("goes on noting where the element is after it is emptied on its way to a first picture", async () => {
    const { module, raise } = engine();
    const onFault = vi.fn();
    const video = element();

    await attachShaka({
      element: video,
      manifestUrl: "/sessions/abc/index.m3u8",
      startSeconds: 4,
      onFault,
      loadShaka: () => Promise.resolve(module),
    });

    video.dispatchEvent(new Event("emptied"));
    Object.defineProperty(video, "readyState", { configurable: true, value: 4 });
    video.currentTime = 30;
    video.dispatchEvent(new Event("timeupdate"));
    raise({ severity: CRITICAL, category: 1, code: 1003 });

    expect(onFault).toHaveBeenCalledWith(expect.objectContaining({ code: 1003 }), 30);
  });

  it("says with a failure where the element was sent, before it has a picture there", async () => {
    const { module, raise } = engine();
    const onFault = vi.fn();
    const video = element();

    await attachShaka({
      element: video,
      manifestUrl: "/sessions/abc/index.m3u8",
      startSeconds: 4,
      onFault,
      loadShaka: () => Promise.resolve(module),
    });

    Object.defineProperty(video, "readyState", { configurable: true, value: 1 });
    video.currentTime = 3600;
    video.dispatchEvent(new Event("seeking"));
    raise({ severity: CRITICAL, category: 1, code: 1003 });

    expect(onFault).toHaveBeenCalledWith(expect.objectContaining({ code: 1003 }), 3600);
  });

  it("passes on that the engine started the element again, with where it was refused", async () => {
    const { module, recover } = engine();
    const onRecovered = vi.fn();
    const video = element();

    await attachShaka({
      element: video,
      manifestUrl: "/sessions/abc/index.m3u8",
      startSeconds: 4,
      onRecovered,
      loadShaka: () => Promise.resolve(module),
    });

    video.currentTime = 15;
    video.dispatchEvent(new Event("error"));
    video.currentTime = 0;
    recover();

    expect(onRecovered).toHaveBeenCalledWith(15);
  });

  it("says where the element last had a picture where the engine started it again unasked", async () => {
    const { module, recover } = engine();
    const onRecovered = vi.fn();
    const video = element();

    await attachShaka({
      element: video,
      manifestUrl: "/sessions/abc/index.m3u8",
      startSeconds: 4,
      onRecovered,
      loadShaka: () => Promise.resolve(module),
    });

    Object.defineProperty(video, "readyState", { configurable: true, value: 4 });
    video.currentTime = 1830;
    video.dispatchEvent(new Event("timeupdate"));
    Object.defineProperty(video, "readyState", { configurable: true, value: 0 });
    video.currentTime = 0;
    video.dispatchEvent(new Event("timeupdate"));
    recover();

    expect(onRecovered).toHaveBeenCalledWith(1830);
  });

  it("keeps where the element last had a picture where it is emptied before it says it refused", async () => {
    const { module, recover } = engine();
    const onRecovered = vi.fn();
    const video = element();

    await attachShaka({
      element: video,
      manifestUrl: "/sessions/abc/index.m3u8",
      startSeconds: 4,
      onRecovered,
      loadShaka: () => Promise.resolve(module),
    });

    Object.defineProperty(video, "readyState", { configurable: true, value: 4 });
    video.currentTime = 1717;
    video.dispatchEvent(new Event("timeupdate"));
    Object.defineProperty(video, "readyState", { configurable: true, value: 0 });
    video.currentTime = 0;
    video.dispatchEvent(new Event("error"));
    recover();

    expect(onRecovered).toHaveBeenCalledWith(1717);
  });

  it("holds where it was refused while the engine starts the emptied element again at the start", async () => {
    const { module, recover } = engine();
    const onRecovered = vi.fn();
    const video = element();

    await attachShaka({
      element: video,
      manifestUrl: "/sessions/abc/index.m3u8",
      startSeconds: 4,
      onRecovered,
      loadShaka: () => Promise.resolve(module),
    });

    Object.defineProperty(video, "readyState", { configurable: true, value: 4 });
    video.currentTime = 1731;
    video.dispatchEvent(new Event("timeupdate"));
    video.currentTime = 0;
    video.dispatchEvent(new Event("error"));
    video.dispatchEvent(new Event("seeking"));
    video.currentTime = 0.04;
    video.dispatchEvent(new Event("timeupdate"));
    recover();

    expect(onRecovered).toHaveBeenCalledWith(1731);
  });

  it("notes where the element is again once the engine has started it again", async () => {
    const { module, recover } = engine();
    const onRecovered = vi.fn();
    const video = element();

    await attachShaka({
      element: video,
      manifestUrl: "/sessions/abc/index.m3u8",
      startSeconds: 4,
      onRecovered,
      loadShaka: () => Promise.resolve(module),
    });

    video.currentTime = 15;
    video.dispatchEvent(new Event("error"));
    recover();
    Object.defineProperty(video, "readyState", { configurable: true, value: 4 });
    video.currentTime = 15.5;
    video.dispatchEvent(new Event("timeupdate"));
    video.currentTime = 40;
    video.dispatchEvent(new Event("timeupdate"));
    recover();

    expect(onRecovered).toHaveBeenLastCalledWith(40);
  });

  it("reads the place the player keeps where it is given one, seeks and all", async () => {
    const { module, raise, recover } = engine();
    const onFault = vi.fn();
    const onRecovered = vi.fn();
    const video = element();
    const place = followPlace(video, 4);

    await attachShaka({
      element: video,
      manifestUrl: "/sessions/abc/index.m3u8",
      startSeconds: 4,
      onFault,
      onRecovered,
      place,
      loadShaka: () => Promise.resolve(module),
    });

    Object.defineProperty(video, "readyState", { configurable: true, value: 4 });
    video.currentTime = 1731;
    video.dispatchEvent(new Event("timeupdate"));
    video.currentTime = 0;
    video.dispatchEvent(new Event("error"));
    place.seek(0.5);
    recover();
    raise({ severity: CRITICAL, category: 3, code: 3014 });

    expect(onRecovered).toHaveBeenCalledWith(0.5);
    expect(onFault).toHaveBeenCalledWith(expect.objectContaining({ code: 3014 }), 0.5);
  });

  it("leaves following the place it was given to whoever gave it", async () => {
    const { module } = engine();
    const video = element();
    const place = followPlace(video, 4);
    const attached = await attachShaka({
      element: video,
      manifestUrl: "/sessions/abc/index.m3u8",
      startSeconds: 4,
      place,
      loadShaka: () => Promise.resolve(module),
    });

    await attached.detach();
    Object.defineProperty(video, "readyState", { configurable: true, value: 4 });
    video.currentTime = 40;
    video.dispatchEvent(new Event("timeupdate"));

    expect(place.read()).toBe(40);
  });

  it("says where it began where the element was never refused", async () => {
    const { module, recover } = engine();
    const onRecovered = vi.fn();

    await attachShaka({
      element: element(),
      manifestUrl: "/sessions/abc/index.m3u8",
      startSeconds: 4,
      onRecovered,
      loadShaka: () => Promise.resolve(module),
    });

    recover();

    expect(onRecovered).toHaveBeenCalledWith(4);
  });

  it("stops noting where the element is refused once it is torn down", async () => {
    const { module, recover } = engine();
    const onRecovered = vi.fn();
    const video = element();
    const attached = await attachShaka({
      element: video,
      manifestUrl: "/sessions/abc/index.m3u8",
      startSeconds: 4,
      onRecovered,
      loadShaka: () => Promise.resolve(module),
    });

    await attached.detach();
    video.currentTime = 15;
    video.dispatchEvent(new Event("error"));
    recover();

    expect(onRecovered).toHaveBeenCalledWith(4);
  });

  it("says nothing about an event that carries no failure", async () => {
    const { module, raise } = engine();
    const onFault = vi.fn();

    await attachShaka({
      element: element(),
      manifestUrl: "/sessions/abc/index.m3u8",
      onFault,
      loadShaka: () => Promise.resolve(module),
    });

    raise({ nothing: true });

    expect(onFault).not.toHaveBeenCalled();
  });

  it("hands back a teardown that destroys the engine", async () => {
    const { module, player } = engine();

    const attached = await attachShaka({
      element: element(),
      manifestUrl: "/sessions/abc/index.m3u8",
      loadShaka: () => Promise.resolve(module),
    });

    await attached.detach();

    expect(player.destroy).toHaveBeenCalled();
  });
});

describe("deliveredFormat", () => {
  it("reports the variant the engine actually selected", () => {
    const found = deliveredFormat(
      [
        { active: false, videoCodec: "hvc1", bandwidth: 40_000_000 },
        {
          active: true,
          videoCodec: "avc1.640028",
          audioCodec: "mp4a.40.2",
          mimeType: "video/mp2t",
          width: 1920,
          height: 1040,
          frameRate: 23.976,
          bandwidth: 14_833_000,
          audioSamplingRate: 48_000,
          channelsCount: 2,
        },
      ],
      null,
    );

    expect(found?.videoCodec).toBe("avc1.640028");
    expect(found?.bitrateKbps).toBe(14_833);
    expect(found?.audioChannels).toBe(2);
  });

  it("says nothing where the engine has chosen no variant yet", () => {
    expect(deliveredFormat([], null)).toBeNull();
    expect(deliveredFormat([{ active: false, videoCodec: "avc1" }], null)).toBeNull();
  });

  it("reports absent figures as absent rather than as zero", () => {
    const found = deliveredFormat([{ active: true }], null);

    expect(found?.videoCodec).toBeNull();
    expect(found?.bitrateKbps).toBeNull();
    expect(found?.frameRate).toBeNull();
  });
});

describe("deliveredFormat, a playlist that declares no bandwidth", () => {
  it("reports the measured rate rather than the nought Valence own playlists give", () => {
    const found = deliveredFormat([{ active: true, bandwidth: 0 }], { streamBandwidth: 0 }, 700);

    expect(found?.bitrateKbps).toBe(700);
  });

  it("prefers a declared figure where there is one to prefer", () => {
    const found = deliveredFormat([{ active: true, bandwidth: 4_500_000 }], null, 700);

    expect(found?.bitrateKbps).toBe(4500);
  });

  it("says nothing rather than nought before a window has been measured", () => {
    const found = deliveredFormat([{ active: true, bandwidth: 0 }], null, null);

    expect(found?.bitrateKbps).toBeNull();
  });
});

describe("attachShaka, reading what is actually being delivered", () => {
  it("resumes where it was left, rather than loading from the top", async () => {
    const made = engine();

    await attachShaka({
      element: element(),
      manifestUrl: "/stream.mpd",
      startSeconds: 120,
      loadShaka: () => Promise.resolve(made.module),
    });

    expect(made.player.load).toHaveBeenCalledWith("/stream.mpd", 120);
  });

  it("takes the engine down when the stream fails to load, leaving nothing buffering", async () => {
    const made = engine();

    vi.mocked(made.player.load).mockRejectedValueOnce(new Error("refused"));

    await expect(
      attachShaka({
        element: element(),
        manifestUrl: "/stream.mpd",
        loadShaka: () => Promise.resolve(made.module),
      }),
    ).rejects.toThrow("refused");

    expect(made.player.destroy).toHaveBeenCalledTimes(1);
  });

  it("says nothing on the first reading, having nothing to measure against", async () => {
    const made = reporting([{ bytesDownloaded: 1_000_000 }]);

    const stream = await attachShaka({
      element: bufferedTo(10),
      manifestUrl: "/stream.mpd",
      loadShaka: () => Promise.resolve(made.module),
    });

    expect(stream.readDelivered()).toBeNull();
  });

  it("reports the rate it measured once two readings are apart", async () => {
    const made = reporting(
      [{ bytesDownloaded: 0 }, { bytesDownloaded: 5_000_000 }],
      [{ active: true, videoCodec: "avc1.640028", bandwidth: 0 }],
    );
    const video = bufferedTo(0);
    let buffered = 0;

    Object.defineProperty(video, "buffered", {
      configurable: true,
      get: () => ({ length: 1, end: () => buffered }),
    });

    const stream = await attachShaka({
      element: video,
      manifestUrl: "/stream.mpd",
      loadShaka: () => Promise.resolve(made.module),
    });

    stream.readDelivered();

    buffered = 10;

    expect(stream.readDelivered()).toEqual(
      expect.objectContaining({ bitrateKbps: (5_000_000 * 8) / 10 / 1000 }),
    );
  });

  it("starts again rather than reporting a negative rate when the counters go backwards", async () => {
    const made = reporting([{ bytesDownloaded: 9_000_000 }, { bytesDownloaded: 1_000_000 }]);

    const stream = await attachShaka({
      element: bufferedTo(10),
      manifestUrl: "/stream.mpd",
      loadShaka: () => Promise.resolve(made.module),
    });

    stream.readDelivered();

    expect(stream.readDelivered()).toBeNull();
  });

  it("treats an element that will not say what it holds as holding nothing", async () => {
    const made = reporting([{ bytesDownloaded: 1 }]);
    const video = element();

    Object.defineProperty(video, "buffered", {
      configurable: true,
      get: () => {
        throw new Error("The element is not ready");
      },
    });

    const stream = await attachShaka({
      element: video,
      manifestUrl: "/stream.mpd",
      loadShaka: () => Promise.resolve(made.module),
    });

    expect(stream.readDelivered()).toBeNull();
  });
});

describe("the timestamps Shaka plays to", () => {
  it("takes them from inside each segment, which keeps a join whole and the sound in step", async () => {
    const { module, player } = engine();

    await attachShaka({
      element: element(),
      manifestUrl: "/manifest.m3u8",
      loadShaka: () => Promise.resolve(module),
    });

    expect(player.configure).toHaveBeenCalledWith({
      manifest: {
        hls: {
          sequenceMode: false,
          ignoreManifestTimestampsInSegmentsMode: true,
          disableClosedCaptionsDetection: true,
        },
      },
    });
  });

  it("does not go looking for captions in the picture, which would pull a resumed film away", async () => {
    const { module, player } = engine();

    await attachShaka({
      element: element(),
      manifestUrl: "/manifest.m3u8",
      loadShaka: () => Promise.resolve(module),
    });

    expect(player.configure).toHaveBeenCalledWith({
      manifest: {
        hls: {
          sequenceMode: false,
          ignoreManifestTimestampsInSegmentsMode: true,
          disableClosedCaptionsDetection: true,
        },
      },
    });
  });

  it("settles that before it loads anything, since it cannot be changed underneath a stream", async () => {
    const order: string[] = [];
    const module: ShakaModule = {
      polyfill: { installAll: vi.fn() },
      Player: class {
        attach = () => Promise.resolve();
        destroy = () => Promise.resolve();
        configure = () => {
          order.push("configure");
        };
        load = () => {
          order.push("load");

          return Promise.resolve();
        };
      },
    };

    await attachShaka({
      element: element(),
      manifestUrl: "/manifest.m3u8",
      loadShaka: () => Promise.resolve(module),
    });

    expect(order.at(-1)).toBe("load");
    expect(order.slice(0, -1)).not.toHaveLength(0);
    expect(order.slice(0, -1).every((step) => step === "configure")).toBe(true);
  });
});

describe("switching between the qualities of a ladder", () => {
  it("starts from a guess at the connection good enough not to open at the lowest rung", async () => {
    const { module, player } = engine();

    await attachShaka({
      element: element(),
      manifestUrl: "/manifest.m3u8",
      loadShaka: () => Promise.resolve(module),
    });

    expect(player.configure).toHaveBeenCalledWith({
      abr: { defaultBandwidthEstimate: 5_000_000 },
    });
  });
});

describe("fetching over several connections", () => {
  it("fetches the segments after this one alongside it, one fewer than the connections asked for", async () => {
    const { module, player } = engine();

    await attachShaka({
      element: element(),
      manifestUrl: "/manifest.m3u8",
      connections: 3,
      loadShaka: () => Promise.resolve(module),
    });

    expect(player.configure).toHaveBeenCalledWith({ streaming: { segmentPrefetchLimit: 2 } });
  });

  it("fetches one at a time where nobody asked for more", async () => {
    const { module, player } = engine();

    await attachShaka({
      element: element(),
      manifestUrl: "/manifest.m3u8",
      loadShaka: () => Promise.resolve(module),
    });

    expect(player.configure).toHaveBeenCalledWith({ streaming: { segmentPrefetchLimit: 0 } });
  });
});
