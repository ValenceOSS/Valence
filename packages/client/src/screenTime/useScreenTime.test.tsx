import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { createElement } from "react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ScreenTimeStanding } from "@ValenceContracts/schemas/ScreenTime";
import { screenTimeQueries } from "@ValenceClient/query/screenTimeQueries";
import { useScreenTime } from "@ValenceClient/screenTime/useScreenTime";

const fetchMock = vi.fn<(input: string, init?: RequestInit) => Promise<Response>>();

const standing = (changes: Partial<ScreenTimeStanding> = {}): ScreenTimeStanding => ({
  state: "counting",
  allowanceSeconds: 3600,
  usedSeconds: 600,
  leftSeconds: 3000,
  bedtime: null,
  secondsUntilChange: 3000,
  mayAskForMore: true,
  ...changes,
});

let cache: QueryClient;

const wrapper = ({ children }: { children: ReactNode }) =>
  createElement(QueryClientProvider, { client: cache }, children);

beforeEach(() => {
  cache = new QueryClient();
  fetchMock.mockReset().mockResolvedValue(Response.json(standing()));
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("useScreenTime", () => {
  it("says how many minutes are left while they run down", async () => {
    const { result } = renderHook(() => useScreenTime(true), { wrapper });

    await waitFor(() => {
      expect(result.current.minutesLeft).toBe(50);
    });
    expect(result.current.isLockedOut).toBe(false);
    expect(result.current.isRunningLow).toBe(false);
  });

  it("is settling until the first answer comes, so nothing shows behind a cover about to fall", async () => {
    const { result } = renderHook(() => useScreenTime(true), { wrapper });

    expect(result.current.isSettling).toBe(true);

    await waitFor(() => {
      expect(result.current.isSettling).toBe(false);
    });
  });

  it("stops settling when the server cannot be asked, keeping nobody out", async () => {
    fetchMock.mockRejectedValue(new TypeError("offline"));

    const { result } = renderHook(() => useScreenTime(true), { wrapper });

    await waitFor(() => {
      expect(result.current.isSettling).toBe(false);
    });
    expect(result.current.isLockedOut).toBe(false);
  });

  it("stays settled while asking again after the server could not be asked", async () => {
    fetchMock.mockRejectedValue(new TypeError("offline"));

    const { result } = renderHook(() => useScreenTime(true), { wrapper });

    await waitFor(() => {
      expect(result.current.isSettling).toBe(false);
    });

    fetchMock.mockReturnValue(new Promise<Response>(() => undefined));

    act(() => {
      void cache.refetchQueries({ queryKey: screenTimeQueries.mine().queryKey });
    });

    await act(() => new Promise((settle) => setTimeout(settle, 20)));

    expect(cache.isFetching()).toBe(1);
    expect(result.current.isSettling).toBe(false);
  });

  it("keeps the profile out once its time is up", async () => {
    fetchMock.mockResolvedValue(Response.json(standing({ state: "up", leftSeconds: 0 })));

    const { result } = renderHook(() => useScreenTime(true), { wrapper });

    await waitFor(() => {
      expect(result.current.isLockedOut).toBe(true);
    });
    expect(result.current.minutesLeft).toBeNull();
  });

  it("asks nothing, and keeps nobody out, until somebody is watching", () => {
    const { result } = renderHook(() => useScreenTime(false), { wrapper });

    expect(fetchMock).not.toHaveBeenCalled();
    expect(result.current.isLockedOut).toBe(false);
    expect(result.current.isSettling).toBe(false);
  });

  it("keeps nobody out where the server does not keep screen time", async () => {
    fetchMock.mockResolvedValue(
      Response.json({ error: "No", code: "x", values: {} }, { status: 404 }),
    );

    const { result } = renderHook(() => useScreenTime(true), { wrapper });

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalled();
    });
    expect(result.current.isLockedOut).toBe(false);
  });

  it("warns once as the last five minutes begin, and not on opening with fewer left", async () => {
    const onRunningLow = vi.fn();
    const { result } = renderHook(() => useScreenTime(true, onRunningLow), { wrapper });

    await waitFor(() => {
      expect(result.current.minutesLeft).toBe(50);
    });

    act(() => {
      cache.setQueryData(screenTimeQueries.mine().queryKey, standing({ leftSeconds: 290 }));
    });

    await waitFor(() => {
      expect(onRunningLow).toHaveBeenCalledTimes(1);
    });

    act(() => {
      cache.setQueryData(screenTimeQueries.mine().queryKey, standing({ leftSeconds: 200 }));
    });

    expect(onRunningLow).toHaveBeenCalledTimes(1);

    fetchMock.mockResolvedValue(Response.json(standing({ leftSeconds: 120 })));

    const opened = vi.fn();
    const fresh = new QueryClient();
    const { result: later } = renderHook(() => useScreenTime(true, opened), {
      wrapper: ({ children }: { children: ReactNode }) =>
        createElement(QueryClientProvider, { client: fresh }, children),
    });

    await waitFor(() => {
      expect(later.current.isRunningLow).toBe(true);
    });
    expect(opened).not.toHaveBeenCalled();
  });
});
