import { afterEach, describe, expect, it, vi } from "vitest";
import { readBrowserPlayer } from "@ValenceScreens/playback/readBrowserPlayer";

const asked = vi.hoisted(() => ({ readEngineSupport: vi.fn(), hasAGpuAdapter: vi.fn() }));

vi.mock("@ValenceScreens/playback/readEngineSupport", () => ({
  readEngineSupport: asked.readEngineSupport,
}));

vi.mock("@ValenceScreens/playback/hasAGpuAdapter", () => ({
  hasAGpuAdapter: asked.hasAGpuAdapter,
}));

const NOTHING = {
  videoCodecs: [],
  tenBitVideoCodecs: [],
  remuxVideoCodecs: [],
  remuxTenBitVideoCodecs: [],
  toneMappedCodecs: [],
  toneMappingChecks: {},
  audioCodecs: [],
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("readBrowserPlayer", () => {
  it("is ready where it decodes a format itself", async () => {
    asked.readEngineSupport.mockResolvedValue({ ...NOTHING, videoCodecs: ["hevc"] });

    expect(await readBrowserPlayer()).toEqual({ state: "ready" });
  });

  it("is partly ready where it can only repackage, saying what keeps it from the rest", async () => {
    asked.readEngineSupport.mockResolvedValue({ ...NOTHING, remuxVideoCodecs: ["h264"] });
    asked.hasAGpuAdapter.mockResolvedValue(false);
    vi.stubGlobal("isSecureContext", true);
    vi.stubGlobal("VideoDecoder", class {});
    vi.stubGlobal("MediaSource", class {});

    expect(await readBrowserPlayer()).toEqual({ state: "partial", gap: "gpu" });
  });

  it("says what is missing where it plays nothing", async () => {
    asked.readEngineSupport.mockResolvedValue(NOTHING);
    asked.hasAGpuAdapter.mockResolvedValue(false);
    vi.stubGlobal("isSecureContext", true);
    vi.stubGlobal("VideoDecoder", class {});
    vi.stubGlobal("MediaSource", class {});

    expect(await readBrowserPlayer()).toEqual({ state: "missing", gap: "gpu" });
  });

  it("blames the address on a page that is not secure", async () => {
    asked.readEngineSupport.mockResolvedValue(NOTHING);
    vi.stubGlobal("isSecureContext", false);

    expect(await readBrowserPlayer()).toEqual({ state: "missing", gap: "address" });
  });
});
