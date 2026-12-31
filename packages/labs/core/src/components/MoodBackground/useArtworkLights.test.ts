import { renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useArtworkLights } from "@ValenceLabs/core/components/MoodBackground/useArtworkLights";

const decodeWith = (outcome: Promise<void>) => {
  const decode = vi.fn(() => outcome);
  HTMLImageElement.prototype.decode = decode;
  return decode;
};

afterEach(() => {
  HTMLImageElement.prototype.decode = () => Promise.resolve();
});

describe("useArtworkLights", () => {
  it("gives no lights without a picture", () => {
    const { result } = renderHook(() => useArtworkLights(null));
    expect(result.current).toEqual({ lights: [], tint: null });
  });

  it("gives no lights when the picture cannot be read", async () => {
    const decode = decodeWith(Promise.reject(new Error("blocked")));
    const { result } = renderHook(() => useArtworkLights("/broken.jpg"));
    await waitFor(() => expect(decode).toHaveBeenCalled());
    expect(result.current).toEqual({ lights: [], tint: null });
  });

  it("gives no lights when there is nothing to draw the picture on", async () => {
    const decode = decodeWith(Promise.resolve());
    const { result } = renderHook(() => useArtworkLights("/heat.jpg"));
    await waitFor(() => expect(decode).toHaveBeenCalled());
    expect(result.current).toEqual({ lights: [], tint: null });
  });
});
