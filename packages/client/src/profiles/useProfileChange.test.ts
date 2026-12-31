import { act, waitFor } from "@testing-library/react";
import { useQueryClient } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import { profileQueries } from "@ValenceClient/query/profileQueries";
import { libraryQueries } from "@ValenceClient/query/libraryQueries";
import { aViewerProfile } from "@ValenceClient/testing/aViewerProfile";
import { renderHookInACache } from "@ValenceClient/testing/renderHookInACache";
import type { ViewerProfile } from "@ValenceContracts/schemas/ViewerProfile";
import { useProfileChange } from "@ValenceClient/profiles/useProfileChange";

const PROFILE = aViewerProfile({ id: "pat", name: "Pat", skipsIntros: false });

/**
 * The hook, in a cache that already holds the profile watching.
 *
 * @returns The hook, the cache, and what the cache was asked to read again.
 */
const drawn = () => {
  const { result } = renderHookInACache(() => ({
    change: useProfileChange(),
    cache: useQueryClient(),
  }));

  result.current.cache.setQueryData(profileQueries.watching().queryKey, PROFILE);

  return {
    result,
    readAgain: vi.spyOn(result.current.cache, "invalidateQueries"),
    watching: () =>
      result.current.cache.getQueryData<ViewerProfile>(profileQueries.watching().queryKey),
  };
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("useProfileChange", () => {
  it("shows a change at once, keeps it, and reads the profile again", async () => {
    const fetchMock = vi.fn(() => Promise.resolve(new Response(null, { status: 200 })));

    vi.stubGlobal("fetch", fetchMock);

    const { result, readAgain, watching } = drawn();
    let isKept = false;

    await act(async () => {
      const kept = result.current.change({ skipsIntros: true });

      expect(watching()?.skipsIntros).toBe(true);
      isKept = await kept;
    });

    expect(isKept).toBe(true);
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/profiles/pat",
      expect.objectContaining({ method: "PATCH" }),
    );
    expect(readAgain).toHaveBeenCalledWith({ queryKey: profileQueries.key });
    expect(readAgain).not.toHaveBeenCalledWith({ queryKey: libraryQueries.seasonalFilmsKey });
  });

  it("reads the seasonal rows again where those were turned on or off", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(new Response(null, { status: 200 }))),
    );

    const { result, readAgain } = drawn();

    await act(async () => {
      await result.current.change({ showsSeasonalRows: false });
    });

    expect(readAgain).toHaveBeenCalledWith({ queryKey: libraryQueries.seasonalFilmsKey });
  });

  it("says so where the server would not keep it, and reads what it holds again", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(new Response(null, { status: 500 }))),
    );

    const { result, readAgain } = drawn();
    let isKept = true;

    await act(async () => {
      isKept = await result.current.change({ skipsIntros: true });
    });

    expect(isKept).toBe(false);
    expect(readAgain).toHaveBeenCalledWith({ queryKey: profileQueries.key });
  });

  it("keeps quick changes in order, each sending what came before it", async () => {
    const sent: string[] = [];
    let letTheFirstLand = (): void => undefined;

    vi.stubGlobal(
      "fetch",
      vi.fn((_path: string, init?: RequestInit) => {
        sent.push(typeof init?.body === "string" ? init.body : "");

        return sent.length === 1
          ? new Promise<Response>((land) => {
              letTheFirstLand = () => {
                land(new Response(null, { status: 200 }));
              };
            })
          : Promise.resolve(new Response(null, { status: 200 }));
      }),
    );

    const { result } = drawn();
    let first = Promise.resolve(false);
    let second = Promise.resolve(false);

    act(() => {
      first = result.current.change({ name: "Patricia" });
      second = result.current.change({ skipsIntros: true });
    });

    await waitFor(() => {
      expect(sent).toHaveLength(1);
    });

    await act(async () => {
      letTheFirstLand();
      await Promise.all([first, second]);
    });

    expect(sent.at(1)).toBe(
      '{"skipsIntros":true,"name":"Patricia","colour":"' + PROFILE.colour + '"}',
    );
  });

  it("changes nothing before the profile watching has been read", async () => {
    const fetchMock = vi.fn();

    vi.stubGlobal("fetch", fetchMock);

    const { result } = renderHookInACache(() => useProfileChange());
    let isKept = true;

    await act(async () => {
      isKept = await result.current({ skipsIntros: true });
    });

    expect(isKept).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
