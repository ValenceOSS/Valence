import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, waitFor } from "@testing-library/react";
import { installPlatform } from "@ValenceClient/platform/installPlatform";
import { aFakePlatform } from "@ValenceClient/testing/aFakePlatform";
import { renderHookInACache } from "@ValenceClient/testing/renderHookInACache";
import { fetchPluginSurface } from "@ValenceClient/plugins/fetchPluginSurface";
import { actOnPluginSurface } from "@ValenceClient/plugins/actOnPluginSurface";
import { SurfaceSchema } from "@ValenceSDK/surface/SurfaceSchema";
import { usePluginSurface } from "@ValenceClient/plugins/usePluginSurface";

vi.mock("@ValenceClient/plugins/fetchPluginSurface", () => ({ fetchPluginSurface: vi.fn() }));
vi.mock("@ValenceClient/plugins/actOnPluginSurface", () => ({ actOnPluginSurface: vi.fn() }));

const place = { kind: "page" as const, pluginId: "anilist", pageId: "tracking" };

const first = SurfaceSchema.parse({ blocks: [{ type: "text", text: "First" }] });

const next = SurfaceSchema.parse({ blocks: [{ type: "text", text: "Next" }] });

const aHost = (confirms = true) => ({
  askToConfirm: vi.fn(() => Promise.resolve(confirms)),
  openOnServer: vi.fn(() => Promise.resolve()),
});

beforeEach(() => {
  installPlatform(aFakePlatform());
  vi.mocked(fetchPluginSurface).mockReset();
  vi.mocked(fetchPluginSurface).mockResolvedValue(first);
  vi.mocked(actOnPluginSurface).mockReset();
});

describe("usePluginSurface", () => {
  it("hands on the plugin’s answer as a new page even where it draws the same as before", async () => {
    vi.mocked(actOnPluginSurface).mockResolvedValue({
      kind: "surface",
      surface: SurfaceSchema.parse({ blocks: [{ type: "text", text: "First" }] }),
    });
    const { result } = renderHookInACache(() => usePluginSurface(place, aHost()));

    await waitFor(() => {
      expect(result.current.surface).toEqual(first);
    });

    const before = result.current.surface;

    await act(async () => {
      await result.current.act({ id: "save" }, {});
    });

    expect(result.current.surface).toEqual(first);
    expect(result.current.surface).not.toBe(before);
  });

  it("reads the page and replaces it with what the plugin draws next", async () => {
    vi.mocked(actOnPluginSurface).mockResolvedValue({ kind: "surface", surface: next });
    const { result } = renderHookInACache(() => usePluginSurface(place, aHost()));

    await waitFor(() => {
      expect(result.current.surface).toEqual(first);
    });

    act(() => {
      void result.current.act({ id: "go" }, { name: "dan" });
    });

    await waitFor(() => {
      expect(result.current.surface).toEqual(next);
    });
    expect(actOnPluginSurface).toHaveBeenCalledWith(place, {
      action: { id: "go" },
      fields: { name: "dan" },
    });
  });

  it("asks first where the plugin wants a press confirmed, and sends nothing when refused", async () => {
    const host = aHost(false);
    const { result } = renderHookInACache(() => usePluginSurface(place, host));

    await waitFor(() => {
      expect(result.current.surface).toBeDefined();
    });

    act(() => {
      void result.current.act({ id: "forget", confirm: "Remove it all?" }, {});
    });

    await waitFor(() => {
      expect(host.askToConfirm).toHaveBeenCalledWith("Remove it all?");
    });
    expect(actOnPluginSurface).not.toHaveBeenCalled();
  });

  it("opens where the server sends somebody, then reads the page again", async () => {
    vi.mocked(actOnPluginSurface).mockResolvedValue({
      kind: "navigate",
      to: "/api/plugins/anilist/connect",
    });
    const host = aHost();
    const { result } = renderHookInACache(() => usePluginSurface(place, host));

    await waitFor(() => {
      expect(result.current.surface).toBeDefined();
    });

    act(() => {
      void result.current.act(
        { id: "valence.accounts.connect", payload: { provider: "anilist" } },
        {},
      );
    });

    await waitFor(() => {
      expect(host.openOnServer).toHaveBeenCalledWith("/api/plugins/anilist/connect");
    });
    await waitFor(() => {
      expect(fetchPluginSurface).toHaveBeenCalledTimes(2);
    });
  });

  it("reads the page again where the press changed nothing it drew", async () => {
    vi.mocked(actOnPluginSurface).mockResolvedValue({ kind: "unchanged" });
    const { result } = renderHookInACache(() => usePluginSurface(place, aHost()));

    await waitFor(() => {
      expect(result.current.surface).toBeDefined();
    });

    act(() => {
      void result.current.act({ id: "refresh" }, {});
    });

    await waitFor(() => {
      expect(fetchPluginSurface).toHaveBeenCalledTimes(2);
    });
  });

  it("says what went wrong, in the server’s words or its own", async () => {
    vi.mocked(actOnPluginSurface)
      .mockRejectedValueOnce(new Error("No, not now."))
      .mockRejectedValueOnce(new Error(""));
    const { result } = renderHookInACache(() => usePluginSurface(place, aHost()));

    await waitFor(() => {
      expect(result.current.surface).toBeDefined();
    });

    act(() => {
      void result.current.act({ id: "go" }, {});
    });

    await waitFor(() => {
      expect(result.current.problem).toBe("No, not now.");
    });

    act(() => {
      void result.current.act({ id: "go" }, {});
    });

    await waitFor(() => {
      expect(result.current.problem).toBe("That didn’t work. Try again in a moment.");
    });
    expect(result.current.isActing).toBe(false);
  });

  it("answers whether the plugin was told", async () => {
    vi.mocked(actOnPluginSurface)
      .mockResolvedValueOnce({ kind: "unchanged" })
      .mockRejectedValueOnce(new Error("No."));
    const { result } = renderHookInACache(() => usePluginSurface(place, aHost()));

    await waitFor(() => {
      expect(result.current.surface).toBeDefined();
    });

    expect(await result.current.act({ id: "save" }, { on: true })).toBe(true);
    expect(await result.current.act({ id: "save" }, { on: false })).toBe(false);
  });

  it("answers that nothing was told where somebody refused to confirm", async () => {
    const { result } = renderHookInACache(() => usePluginSurface(place, aHost(false)));

    await waitFor(() => {
      expect(result.current.surface).toBeDefined();
    });

    expect(await result.current.act({ id: "save", confirm: "Sure?" }, {})).toBe(false);
  });

  it("reads a page again after the seconds it asked for, and not one that asked for none", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });

    try {
      vi.mocked(fetchPluginSurface).mockResolvedValue(
        SurfaceSchema.parse({ blocks: [], redrawAfterSeconds: 5 }),
      );
      const redrawn = renderHookInACache(() => usePluginSurface(place, aHost()));

      await waitFor(() => {
        expect(fetchPluginSurface).toHaveBeenCalledTimes(1);
      });
      await vi.advanceTimersByTimeAsync(5_100);
      expect(fetchPluginSurface).toHaveBeenCalledTimes(2);
      redrawn.unmount();

      vi.mocked(fetchPluginSurface).mockClear();
      vi.mocked(fetchPluginSurface).mockResolvedValue(first);
      renderHookInACache(() =>
        usePluginSurface({ kind: "page", pluginId: "trakt", pageId: "history" }, aHost()),
      );

      await waitFor(() => {
        expect(fetchPluginSurface).toHaveBeenCalledTimes(1);
      });
      await vi.advanceTimersByTimeAsync(30_000);
      expect(fetchPluginSurface).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it("keeps the page it has where a later reading fails, and reads nothing again while a press is confirmed", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });

    try {
      const redrawing = SurfaceSchema.parse({ blocks: [], redrawAfterSeconds: 5 });
      let answer: (isConfirmed: boolean) => void = () => undefined;
      const host = {
        askToConfirm: vi.fn(
          () =>
            new Promise<boolean>((resolve) => {
              answer = resolve;
            }),
        ),
        openOnServer: vi.fn(() => Promise.resolve()),
      };

      vi.mocked(fetchPluginSurface)
        .mockResolvedValueOnce(redrawing)
        .mockRejectedValueOnce(new Error("Away"))
        .mockResolvedValue(redrawing);
      const { result } = renderHookInACache(() => usePluginSurface(place, host));

      await waitFor(() => {
        expect(result.current.surface).toEqual(redrawing);
      });
      await vi.advanceTimersByTimeAsync(5_100);
      expect(fetchPluginSurface).toHaveBeenCalledTimes(2);
      expect(result.current.isError).toBe(false);
      expect(result.current.surface).toEqual(redrawing);

      let isTold: Promise<boolean> = Promise.resolve(true);

      act(() => {
        isTold = result.current.act({ id: "stop", confirm: "Stop?" }, {});
      });
      await vi.advanceTimersByTimeAsync(20_000);
      expect(fetchPluginSurface).toHaveBeenCalledTimes(2);

      await act(async () => {
        answer(false);
        await isTold;
      });
      await vi.advanceTimersByTimeAsync(5_100);
      expect(fetchPluginSurface).toHaveBeenCalledTimes(3);
    } finally {
      vi.useRealTimers();
    }
  });

  it("reads the page again when asked to", async () => {
    vi.mocked(fetchPluginSurface).mockRejectedValueOnce(new Error("Away")).mockResolvedValue(first);
    const { result } = renderHookInACache(() => usePluginSurface(place, aHost()));

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });

    act(() => {
      result.current.retry();
    });

    await waitFor(() => {
      expect(result.current.surface).toEqual(first);
    });
  });
});
