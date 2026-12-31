import { afterEach, describe, expect, it, vi } from "vitest";
import { hasAGpuAdapter } from "@ValenceScreens/playback/hasAGpuAdapter";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("hasAGpuAdapter", () => {
  it("says no where the browser knows nothing of WebGPU", async () => {
    vi.stubGlobal("navigator", {});

    expect(await hasAGpuAdapter()).toBe(false);
  });

  it("says no where the browser will not hand over a card", async () => {
    vi.stubGlobal("navigator", { gpu: { requestAdapter: () => Promise.resolve(null) } });

    expect(await hasAGpuAdapter()).toBe(false);
  });

  it("says yes where it hands one over", async () => {
    vi.stubGlobal("navigator", { gpu: { requestAdapter: () => Promise.resolve({}) } });

    expect(await hasAGpuAdapter()).toBe(true);
  });
});
