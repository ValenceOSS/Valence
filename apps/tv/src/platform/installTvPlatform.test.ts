import { platformInUse } from "@ValenceClient/platform/installPlatform";
import { rememberServerAddress } from "@ValenceClient/session/serverAddress";
import { theTvsMusicAudio } from "@ValenceTv/music/theTvsMusicAudio";
import { installTvPlatform } from "@ValenceTv/platform/installTvPlatform";
import { hintsAboutThisTv } from "@ValenceTv/platform/hintsAboutThisTv";

const realFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = realFetch;
});

describe("installTvPlatform", () => {
  it("tells the application it is on a television that keeps no files", () => {
    installTvPlatform();

    const platform = platformInUse();

    expect(platform.thisClientKind()).toBe("tv");
    expect(platform.describeThisClient()).toBe("Living Room");
    expect(platform.canKeepFiles()).toBe(false);
    expect(platform.buildInfo()).toBeNull();
    expect(platform.musicAudio).toBe(theTvsMusicAudio);
    expect(platform.thisClientId()).toBe(platform.thisClientId());
  });

  it("aims fetch at the server", async () => {
    const sent = jest.fn<Promise<Response>, [string | URL | Request]>(() =>
      Promise.resolve(new Response("{}")),
    );

    globalThis.fetch = sent;
    installTvPlatform();
    rememberServerAddress("http://valence.local:3000");

    await fetch("/api/profiles");

    expect(sent.mock.calls[0]?.[0]).toBe("http://valence.local:3000/api/profiles");
  });

  it("describes the television it runs on", () => {
    installTvPlatform();

    expect(platformInUse().describeThisDevice()).toEqual(hintsAboutThisTv());
  });
});
