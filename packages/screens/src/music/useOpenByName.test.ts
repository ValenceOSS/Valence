import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useOpenByName } from "@ValenceScreens/music/useOpenByName";

const { found, open, go, notice } = vi.hoisted(() => ({
  found: vi.fn(),
  open: vi.fn(),
  go: vi.fn(),
  notice: { failed: vi.fn(), say: vi.fn(), working: vi.fn(), forget: vi.fn() },
}));

vi.mock("@ValenceClient/music/findByName", () => ({ findByName: found }));

vi.mock("@ValenceScreens/music/useMusicNavigation", () => ({
  useMusicNavigation: () => ({ view: { kind: "home" }, open }),
}));

vi.mock("@ValenceScreens/navigation/usePlace", () => ({ usePlace: () => ({ go }) }));

vi.mock("@ValenceLabs/core/components/Toast/failed", () => ({ failed: notice.failed }));
vi.mock("@ValenceLabs/core/components/Toast/say", () => ({ say: notice.say }));
vi.mock("@ValenceLabs/core/components/Toast/working", () => ({ working: notice.working }));
vi.mock("@ValenceLabs/core/components/Toast/dismiss", () => ({ dismiss: notice.forget }));

beforeEach(() => {
  vi.clearAllMocks();
});

const press = async (asked: Parameters<ReturnType<typeof useOpenByName>>[0]) => {
  const { result } = renderHook(() => useOpenByName());

  await act(async () => {
    result.current(asked);
    await Promise.resolve();
  });
};

describe("useOpenByName", () => {
  it("opens the library’s page for what it finds there", async () => {
    found.mockResolvedValue({
      place: { view: { kind: "artist", id: "a" } },
      isArtistInstead: false,
    });

    await press({ kind: "artist", artist: "Olivia Dean" });

    expect(open).toHaveBeenCalledWith({ kind: "artist", id: "a" });
    expect(notice.say).not.toHaveBeenCalled();
  });

  it("opens the page for asking for what the library lacks", async () => {
    found.mockResolvedValue({ place: { ask: { kind: "album", id: "x" } }, isArtistInstead: false });

    await press({ kind: "album", album: "The Art of Loving", artist: "Olivia Dean" });

    expect(go).toHaveBeenCalledWith({ asking: "album:x" });
  });

  it("says where an album’s artist opened in its place, and where nothing was found", async () => {
    found.mockResolvedValueOnce({
      place: { ask: { kind: "artist", id: "y" } },
      isArtistInstead: true,
    });

    await press({ kind: "album", album: "Nowhere", artist: "Olivia Dean" });

    expect(notice.say).toHaveBeenCalledWith(
      "Nowhere couldn't be found, so Olivia Dean is open instead.",
    );
    expect(go).toHaveBeenCalledWith({ asking: "artist:y" });

    found.mockResolvedValueOnce(null);

    await press({ kind: "artist", artist: "Nobody" });

    expect(notice.failed).toHaveBeenCalledWith("Nobody couldn't be found.");
  });
});
