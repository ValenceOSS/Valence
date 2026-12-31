import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderInAnAddress } from "@ValenceScreens/testing/renderInAnAddress";
import { GifSearch } from "@ValenceScreens/components/FaceEditor/components/GifSearch/GifSearch";

const GIF = {
  id: "wave",
  title: "Waving",
  still: "https://static.klipy.com/a.jpg",
  moving: "https://static.klipy.com/a.webp",
  picture: "https://static.klipy.com/a.gif",
  width: 4,
  height: 3,
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("GifSearch", () => {
  it("searches KLIPY for what was typed and hands over the GIF chosen", async () => {
    const fetching = vi.fn((url: string) =>
      Promise.resolve(
        Response.json(
          url.includes("/categories")
            ? { isOn: true, categories: [] }
            : { gifs: [GIF], hasMore: false },
        ),
      ),
    );
    const onPick = vi.fn();

    vi.stubGlobal("fetch", fetching);
    renderInAnAddress(<GifSearch onPick={onPick} />);

    await userEvent.type(screen.getByRole("searchbox", { name: "Search KLIPY" }), "wave");
    await userEvent.click(await screen.findByRole("button", { name: "Waving" }));

    expect(onPick).toHaveBeenCalledWith(GIF);
    await waitFor(() => {
      expect(fetching.mock.calls.some(([url]) => url.includes("q=wave"))).toBe(true);
    });
  });
});
