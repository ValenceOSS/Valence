import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { useLookedUpPicture } from "@ValenceClient/music/useLookedUpPicture";

afterEach(() => {
  vi.unstubAllGlobals();
});

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
);

describe("useLookedUpPicture", () => {
  it("draws any other picture at once, without asking after it", () => {
    const fetchMock = vi.fn();

    vi.stubGlobal("fetch", fetchMock);

    const { result } = renderHook(() => useLookedUpPicture("/api/music/albums/a/artwork"), {
      wrapper,
    });

    expect(result.current).toEqual({ src: "/api/music/albums/a/artwork", isLooking: false });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("asks after a looked-up picture at a whole address, as the phone and television give it", async () => {
    const fetchMock = vi.fn(() => Promise.resolve(new Response(null, { status: 202 })));
    const src = "https://valence.test/api/music/catalogue/covers/a?title=A&artist=B";

    vi.stubGlobal("fetch", fetchMock);

    const { result } = renderHook(() => useLookedUpPicture(src, { isPictureWanted: false }), {
      wrapper,
    });

    expect(result.current).toEqual({ src: null, isLooking: true });
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        src,
        expect.objectContaining({ headers: { prefer: "respond-async, return=minimal" } }),
      );
    });
  });

  it("draws a looked-up picture the app holds already, without asking after it", async () => {
    const fetchMock = vi.fn();
    const src = "https://valence.test/api/music/catalogue/covers/a?title=A&artist=B";
    const isHeld = vi.fn(() => Promise.resolve(true));

    vi.stubGlobal("fetch", fetchMock);

    const { result } = renderHook(
      () => useLookedUpPicture(src, { isPictureWanted: false, isHeld }),
      { wrapper },
    );

    expect(result.current).toEqual({ src: null, isLooking: true });
    await waitFor(() => {
      expect(result.current).toEqual({ src, isLooking: false });
    });
    expect(isHeld).toHaveBeenCalledWith(src);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("asks after a looked-up picture the app does not hold, or cannot tell", async () => {
    const fetchMock = vi.fn(() => Promise.resolve(new Response(null, { status: 204 })));
    const src = "https://valence.test/api/music/catalogue/covers/a?title=A&artist=B";

    vi.stubGlobal("fetch", fetchMock);

    const { result } = renderHook(
      () =>
        useLookedUpPicture(src, {
          isPictureWanted: false,
          isHeld: () => Promise.reject(new Error("cannot tell")),
        }),
      { wrapper },
    );

    await waitFor(() => {
      expect(result.current).toEqual({ src, isLooking: false });
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("draws a looked-up picture only once the server says it is ready", async () => {
    const src = "/api/music/catalogue/artists/picture?name=Drake";

    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(new Response(new Uint8Array([1]), { status: 200 }))),
    );

    const { result } = renderHook(() => useLookedUpPicture(src), { wrapper });

    expect(result.current).toEqual({ src: null, isLooking: true });

    await waitFor(() => {
      expect(result.current).toEqual({ src, isLooking: false });
    });
  });

  it("stops looking where the server has no picture", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(new Response(null, { status: 404 }))),
    );

    const { result } = renderHook(
      () => useLookedUpPicture("/api/music/catalogue/artists/picture?name=Nobody"),
      { wrapper },
    );

    await waitFor(() => {
      expect(result.current).toEqual({ src: null, isLooking: false });
    });
  });

  it("gives up after forty asks the server is still looking, says so, and stops spinning", async () => {
    const src = "/api/music/catalogue/covers/a?title=A&artist=B";
    const client = new QueryClient();
    const onGivenUp = vi.fn();

    for (let ask = 0; ask < 39; ask += 1) {
      client.setQueryData(["lookedUpPicture", src], "looking");
    }

    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(new Response(null, { status: 202 }))),
    );

    vi.useFakeTimers({ shouldAdvanceTime: true });
    onTestFinished(() => {
      vi.useRealTimers();
    });

    const { result } = renderHook(() => useLookedUpPicture(src, { onGivenUp }), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      ),
    });

    await act(() => vi.advanceTimersByTimeAsync(2_500));
    await waitFor(
      () => {
        expect(result.current).toEqual({ src: null, isLooking: false });
      },
      { timeout: 5000 },
    );
    expect(onGivenUp).toHaveBeenCalledTimes(1);
  }, 10_000);
});
