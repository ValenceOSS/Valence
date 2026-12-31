import { describe, expect, it, vi } from "vitest";
import { aFakeMusicPlayerWith } from "@ValenceClient/testing/aFakeMusicPlayerWith";
import { aTrack } from "@ValenceClient/testing/aTrack";
import { fetchPicks } from "@ValenceClient/music/fetchMusic";
import { startRadio } from "@ValenceClient/music/startRadio";

vi.mock("@ValenceClient/music/fetchMusic", () => ({ fetchPicks: vi.fn() }));

describe("startRadio", () => {
  it("plays a few of the songs it starts from, then songs like them, each once", async () => {
    const { player } = aFakeMusicPlayerWith(() => vi.fn());
    const seed = [aTrack(1), aTrack(2)];

    vi.mocked(fetchPicks).mockResolvedValue([aTrack(2), aTrack(3)]);

    await startRadio(player, seed, "artist-1", "Muse");

    expect(fetchPicks).toHaveBeenCalledWith([aTrack(1).id, aTrack(2).id]);
    expect(player.play).toHaveBeenCalledWith(
      expect.arrayContaining([aTrack(1), aTrack(2), aTrack(3)]),
      0,
      { source: { kind: "radio", id: "artist-1", name: "Muse Radio" } },
    );
    expect(vi.mocked(player.play).mock.calls[0]?.[0]).toHaveLength(3);
  });

  it("plays nothing from nothing", async () => {
    const { player } = aFakeMusicPlayerWith(() => vi.fn());

    await startRadio(player, [], "x", "Nobody");

    expect(player.play).not.toHaveBeenCalled();
  });
});
