import { describe, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { Surface } from "@ValenceSDK/surface/SurfaceSchema";
import { usePluginFields } from "@ValenceClient/plugins/usePluginFields";

const PAGE: Surface = {
  blocks: [
    { type: "textField", field: "link", label: "Link" },
    {
      type: "section",
      children: [
        {
          type: "toggle",
          field: "scrobble",
          label: "Scrobble",
          value: false,
          action: { id: "save" },
        },
      ],
    },
  ],
};

describe("usePluginFields", () => {
  it("starts from what the plugin drew and sends every field with a press", () => {
    const onAct = vi.fn(() => Promise.resolve(true));
    const { result } = renderHook(() => usePluginFields(PAGE, onAct));

    expect(result.current.fields).toEqual({ link: "", scrobble: false });

    act(() => {
      result.current.change("link", "https://example.com/list");
    });
    act(() => {
      result.current.act({ id: "import" });
    });

    expect(onAct).toHaveBeenCalledWith(
      { id: "import" },
      { link: "https://example.com/list", scrobble: false },
    );
  });

  it("sends a flipped switch at once with its new value, and keeps it where the plugin was told", async () => {
    const onAct = vi.fn(() => Promise.resolve(true));
    const { result } = renderHook(() => usePluginFields(PAGE, onAct));

    act(() => {
      result.current.flip("scrobble", true, { id: "save" });
    });

    expect(onAct).toHaveBeenCalledWith({ id: "save" }, { link: "", scrobble: true });
    await waitFor(() => {
      expect(result.current.fields["scrobble"]).toBe(true);
    });
  });

  it("flips a switch back where the plugin was not told", async () => {
    const onAct = vi.fn(() => Promise.resolve(false));
    const { result } = renderHook(() => usePluginFields(PAGE, onAct));

    act(() => {
      result.current.flip("scrobble", true, { id: "save" });
    });

    expect(result.current.fields["scrobble"]).toBe(true);
    await waitFor(() => {
      expect(result.current.fields["scrobble"]).toBe(false);
    });
  });

  it("keeps what somebody changed and has not sent when the page is drawn again", () => {
    const onAct = vi.fn(() => Promise.resolve(true));
    const { result, rerender } = renderHook(({ surface }) => usePluginFields(surface, onAct), {
      initialProps: { surface: PAGE },
    });

    act(() => {
      result.current.change("link", "https://example.com/list");
    });
    rerender({
      surface: {
        blocks: [
          { type: "textField", field: "link", label: "Link" },
          { type: "toggle", field: "scrobble", label: "Scrobble", value: true },
          { type: "progress", value: 0.5 },
        ],
      },
    });

    expect(result.current.fields).toEqual({ link: "https://example.com/list", scrobble: true });
  });

  it("starts again from the plugin’s page once what was changed has been sent", () => {
    const onAct = vi.fn(() => Promise.resolve(true));
    const { result, rerender } = renderHook(({ surface }) => usePluginFields(surface, onAct), {
      initialProps: { surface: PAGE },
    });

    act(() => {
      result.current.change("link", "https://example.com/list");
    });
    act(() => {
      result.current.act({ id: "import" });
    });
    rerender({ surface: { blocks: [{ type: "textField", field: "link", label: "Link" }] } });

    expect(result.current.fields).toEqual({ link: "" });
  });

  it("keeps what was changed and not sent where a press was refused or failed, through the next drawing", async () => {
    const onAct = vi.fn(() => Promise.resolve(false));
    const { result, rerender } = renderHook(({ surface }) => usePluginFields(surface, onAct), {
      initialProps: { surface: PAGE },
    });

    act(() => {
      result.current.change("link", "https://example.com/list");
    });
    act(() => {
      result.current.act({ id: "import", confirm: "Import it?" });
    });
    await waitFor(() => {
      expect(result.current.fields["link"]).toBe("https://example.com/list");
    });
    rerender({ surface: { ...PAGE } });

    expect(result.current.fields["link"]).toBe("https://example.com/list");

    act(() => {
      result.current.flip("scrobble", true, { id: "save" });
    });
    await waitFor(() => {
      expect(result.current.fields).toEqual({
        link: "https://example.com/list",
        scrobble: false,
      });
    });
  });

  it("keeps what somebody typed while a press that then failed was being answered", async () => {
    let answer: (isTold: boolean) => void = () => undefined;
    const onAct = vi.fn(
      () =>
        new Promise<boolean>((resolve) => {
          answer = resolve;
        }),
    );
    const { result } = renderHook(() => usePluginFields(PAGE, onAct));

    act(() => {
      result.current.change("link", "https://example.com/a");
    });
    act(() => {
      result.current.act({ id: "import" });
    });
    act(() => {
      result.current.change("link", "https://example.com/ab");
    });
    await act(async () => {
      answer(false);
      await Promise.resolve();
    });

    expect(result.current.fields["link"]).toBe("https://example.com/ab");
  });
});
