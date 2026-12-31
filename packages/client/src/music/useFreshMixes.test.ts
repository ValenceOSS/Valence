import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import { createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { musicQueries } from "@ValenceClient/query/musicQueries";
import { aFakeSocket } from "@ValenceClient/testing/aFakeSocket";
import { useFreshMixes } from "@ValenceClient/music/useFreshMixes";
import type { ReactNode } from "react";

const getRealtimeClient = vi.hoisted(() => vi.fn());

vi.mock("@ValenceClient/realtime/getRealtimeClient", () => ({ getRealtimeClient }));

describe("useFreshMixes", () => {
  it("reads today’s mixes again the moment the server says new ones are ready, and nothing else", () => {
    const fake = aFakeSocket();
    const cache = new QueryClient();
    const invalidate = vi.spyOn(cache, "invalidateQueries");

    getRealtimeClient.mockReturnValue(fake.client);

    const { unmount } = renderHook(
      () => {
        useFreshMixes();
      },
      {
        wrapper: ({ children }: { children: ReactNode }) =>
          createElement(QueryClientProvider, { client: cache }, children),
      },
    );

    act(() => {
      fake.say("playback", {
        kind: "event",
        topic: "playback",
        atMs: 0,
        folded: 0,
        payload: { kind: "musicDevicesChanged" },
      });
    });

    expect(invalidate).not.toHaveBeenCalled();

    act(() => {
      fake.say("playback", {
        kind: "event",
        topic: "playback",
        atMs: 0,
        folded: 0,
        payload: { kind: "mixesReady", profileId: "p" },
      });
    });

    expect(invalidate).toHaveBeenCalledWith({ queryKey: musicQueries.mixes().queryKey });

    unmount();

    expect(fake.stopped).toContain("playback");
  });
});
