import { act, waitFor } from "@testing-library/react";
import { useQueryClient } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderHookInACache } from "@ValenceClient/testing/renderHookInACache";
import { libraryQueries } from "@ValenceClient/query/libraryQueries";
import { useHomePreferences } from "@ValenceClient/home/useHomePreferences";

const CHOSEN = { leftOutLibraryIds: [], leftOutGenres: [], leftOutSections: [] };

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("useHomePreferences", () => {
  it("reads what the profile keeps off its home page", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(Response.json(CHOSEN))),
    );

    const { result } = renderHookInACache(() => useHomePreferences(true));

    await waitFor(() => {
      expect(result.current.preferences).toEqual(CHOSEN);
    });
  });

  it("asks nothing of a server that does not keep it", () => {
    const fetchMock = vi.fn(() => Promise.resolve(Response.json(CHOSEN)));

    vi.stubGlobal("fetch", fetchMock);

    const { result } = renderHookInACache(() => useHomePreferences(false));

    expect(result.current.preferences).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("shows a change at once, keeps what the server answered, and reads the home page again", async () => {
    const fetchMock = vi.fn((_path: string, init?: RequestInit) =>
      Promise.resolve(
        Response.json(init?.method === "PATCH" ? { ...CHOSEN, leftOutGenres: ["Anime"] } : CHOSEN),
      ),
    );

    vi.stubGlobal("fetch", fetchMock);

    const { result } = renderHookInACache(() => ({
      home: useHomePreferences(true),
      cache: useQueryClient(),
    }));
    const invalidate = vi.spyOn(result.current.cache, "invalidateQueries");

    await waitFor(() => {
      expect(result.current.home.preferences).not.toBeNull();
    });

    let kept = false;

    await act(async () => {
      kept = await result.current.home.change({ leftOutGenres: ["Anime"] });
    });

    expect(kept).toBe(true);
    await waitFor(() => {
      expect(result.current.home.preferences?.leftOutGenres).toEqual(["Anime"]);
    });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["library", "across"] });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: libraryQueries.comingUp().queryKey });
    expect(invalidate).not.toHaveBeenCalledWith({ queryKey: ["library"] });
  });

  it("works a change out from what is kept off at the moment it is made", async () => {
    const fetchMock = vi.fn((_path: string, init?: RequestInit) =>
      Promise.resolve(
        Response.json(
          init?.method === "PATCH"
            ? { ...CHOSEN, leftOutGenres: ["Drama", "Anime"] }
            : { ...CHOSEN, leftOutGenres: ["Drama"] },
        ),
      ),
    );

    vi.stubGlobal("fetch", fetchMock);

    const { result } = renderHookInACache(() => useHomePreferences(true));

    await waitFor(() => {
      expect(result.current.preferences).not.toBeNull();
    });

    await act(async () => {
      await result.current.change((was) => ({ leftOutGenres: [...was.leftOutGenres, "Anime"] }));
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/home-preferences",
      expect.objectContaining({ body: '{"leftOutGenres":["Drama","Anime"]}' }),
    );
  });

  it("reads what is kept off first where a change comes before it has been read", async () => {
    const fetchMock = vi.fn((_path: string, init?: RequestInit) =>
      Promise.resolve(
        Response.json(
          init?.method === "PATCH"
            ? { ...CHOSEN, leftOutGenres: ["Drama", "Anime"] }
            : { ...CHOSEN, leftOutGenres: ["Drama"] },
        ),
      ),
    );

    vi.stubGlobal("fetch", fetchMock);

    const { result } = renderHookInACache(() => useHomePreferences(false));

    await act(async () => {
      await result.current.change((was) => ({ leftOutGenres: [...was.leftOutGenres, "Anime"] }));
    });

    expect(fetchMock).toHaveBeenLastCalledWith(
      "/api/home-preferences",
      expect.objectContaining({ body: '{"leftOutGenres":["Drama","Anime"]}' }),
    );
  });

  it("keeps nothing where what is kept off cannot be read", async () => {
    const fetchMock = vi.fn(() => Promise.resolve(new Response(null, { status: 500 })));

    vi.stubGlobal("fetch", fetchMock);

    const { result } = renderHookInACache(() => useHomePreferences(false));

    let isKept = true;

    await act(async () => {
      isKept = await result.current.change({ leftOutGenres: ["Anime"] });
    });

    expect(isKept).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("puts a change back where the server would not keep it, and reads the home page again", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn((_path: string, init?: RequestInit) =>
        Promise.resolve(
          init?.method === "PATCH" ? new Response(null, { status: 500 }) : Response.json(CHOSEN),
        ),
      ),
    );

    const { result } = renderHookInACache(() => ({
      home: useHomePreferences(true),
      cache: useQueryClient(),
    }));
    const invalidate = vi.spyOn(result.current.cache, "invalidateQueries");

    await waitFor(() => {
      expect(result.current.home.preferences).not.toBeNull();
    });

    let kept = true;

    await act(async () => {
      kept = await result.current.home.change({ leftOutGenres: ["Anime"] });
    });

    expect(kept).toBe(false);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["library", "across"] });
    await waitFor(() => {
      expect(result.current.home.preferences?.leftOutGenres).toEqual([]);
    });
  });

  it("keeps quick changes in the order they were made, each building on the one before", async () => {
    const sent: string[] = [];
    let letTheFirstLand = (): void => undefined;
    const fetchMock = vi.fn((_path: string, init?: RequestInit) => {
      if (init?.method !== "PATCH") {
        return Promise.resolve(Response.json(CHOSEN));
      }

      const body = typeof init.body === "string" ? init.body : "";

      sent.push(body);

      const answer = Response.json({ ...CHOSEN, ...JSON.parse(body) });

      return sent.length === 1
        ? new Promise<Response>((land) => {
            letTheFirstLand = () => {
              land(answer);
            };
          })
        : Promise.resolve(answer);
    });

    vi.stubGlobal("fetch", fetchMock);

    const { result } = renderHookInACache(() => useHomePreferences(true));

    await waitFor(() => {
      expect(result.current.preferences).not.toBeNull();
    });

    let first = Promise.resolve(false);
    let second = Promise.resolve(false);

    act(() => {
      first = result.current.change((was) => ({ leftOutGenres: [...was.leftOutGenres, "Anime"] }));
      second = result.current.change((was) => ({ leftOutGenres: [...was.leftOutGenres, "Drama"] }));
    });

    await waitFor(() => {
      expect(sent).toHaveLength(1);
    });
    expect(result.current.preferences?.leftOutGenres).toEqual(["Anime", "Drama"]);

    await act(async () => {
      letTheFirstLand();
      await Promise.all([first, second]);
    });

    expect(sent).toEqual(['{"leftOutGenres":["Anime"]}', '{"leftOutGenres":["Anime","Drama"]}']);
    expect(result.current.preferences?.leftOutGenres).toEqual(["Anime", "Drama"]);
  });
});
