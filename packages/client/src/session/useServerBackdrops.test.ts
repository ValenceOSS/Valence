import { renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useServerBackdrops } from "@ValenceClient/session/useServerBackdrops";

describe("useServerBackdrops", () => {
  it("finds each picture where its server keeps it", async () => {
    const { result } = renderHook(() =>
      useServerBackdrops(["http://localhost:8431", "http://localhost:8433"]),
    );

    await waitFor(() => {
      expect(result.current.get("http://localhost:8433")).toBe(
        "http://localhost:8433/api/splashscreen",
      );
    });
    expect(result.current.get("http://localhost:8431")).toBe(
      "http://localhost:8431/api/splashscreen",
    );
  });

  it("asks each server once however often it is drawn, and keeps none it has none of", async () => {
    const readBackdrop = vi.fn((address: string) =>
      Promise.resolve(address.endsWith("8431") ? "data:image/webp;base64,AA" : null),
    );
    const addresses = ["http://localhost:8431", "http://localhost:8433"];
    const { result, rerender } = renderHook(() => useServerBackdrops(addresses, readBackdrop));

    await waitFor(() => {
      expect(result.current.size).toBe(2);
    });
    rerender();

    expect(result.current.get("http://localhost:8431")).toBe("data:image/webp;base64,AA");
    expect(result.current.get("http://localhost:8433")).toBeNull();
    expect(readBackdrop).toHaveBeenCalledTimes(2);
  });
});
