import { waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderHookInACache } from "@ValenceClient/testing/renderHookInACache";
import {
  followAudiobooks,
  hideAudiobooks,
  fetchAudiobookPreferences,
} from "@ValenceClient/books/fetchAudiobookPreferences";
import { useAudiobookWishes } from "@ValenceScreens/books/useAudiobookWishes";

const toast = vi.hoisted(() => vi.fn());

vi.mock("@ValenceLabs/core/components/Toast/say", () => ({ say: toast }));
vi.mock("@ValenceClient/books/fetchAudiobookPreferences", () => ({
  fetchAudiobookPreferences: vi.fn(),
  followAudiobooks: vi.fn(),
  hideAudiobooks: vi.fn(),
}));

const SERIES = { kind: "series", key: "S1", name: "Mistborn" } as const;

afterEach(() => {
  toast.mockReset();
});

describe("useAudiobookWishes", () => {
  it("knows what a profile follows, and follows and stops following, saying so", async () => {
    vi.mocked(fetchAudiobookPreferences).mockResolvedValue({ follows: [SERIES], hidden: [] });
    vi.mocked(followAudiobooks).mockResolvedValue(true);

    const { result } = renderHookInACache(() => useAudiobookWishes());

    await waitFor(() => {
      expect(result.current.isFollowing("series", "S1")).toBe(true);
    });
    expect(result.current.isFollowing("author", "S1")).toBe(false);

    result.current.follow(SERIES, false);

    await waitFor(() => {
      expect(toast).toHaveBeenCalledWith("No longer following Mistborn.");
    });

    result.current.follow(SERIES, true);

    await waitFor(() => {
      expect(toast).toHaveBeenCalledWith("Following Mistborn.");
    });
  });

  it("hides and unhides, and says when it could not be saved", async () => {
    vi.mocked(fetchAudiobookPreferences).mockResolvedValue({ follows: [], hidden: [] });
    vi.mocked(hideAudiobooks)
      .mockResolvedValueOnce(true)
      .mockResolvedValueOnce(true)
      .mockResolvedValueOnce(false);

    const { result } = renderHookInACache(() => useAudiobookWishes());
    const romance = { kind: "genre", key: "romance", name: "Romance" } as const;

    result.current.hide(romance, true);

    await waitFor(() => {
      expect(toast).toHaveBeenCalledWith("Romance won’t be suggested.");
    });

    result.current.hide(romance, false);

    await waitFor(() => {
      expect(toast).toHaveBeenCalledWith("Romance can be suggested again.");
    });

    result.current.hide(romance, true);

    await waitFor(() => {
      expect(toast).toHaveBeenCalledWith("That couldn’t be saved. Try again.");
    });
  });
});
