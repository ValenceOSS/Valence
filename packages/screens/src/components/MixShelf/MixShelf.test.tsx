import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderInAnAddress } from "@ValenceScreens/testing/renderInAnAddress";
import { aFakeMusicPlayer } from "@ValenceClient/testing/aFakeMusicPlayer";
import { aTrack } from "@ValenceClient/testing/aTrack";
import { answerMusicRequests } from "@ValenceScreens/testing/answerMusicRequests";
import { MixShelf } from "@ValenceScreens/components/MixShelf/MixShelf";
import type { MusicMixSummary } from "@ValenceContracts/schemas/MusicMix";

vi.mock("@ValenceClient/music/theMusicPlayer", () => ({
  theMusicPlayer: () => fake.player,
}));

let fake = aFakeMusicPlayer();

const MIX = {
  id: "decade-2020",
  kind: "decade",
  title: "2020s Mix",
  detail: "Music from the 2020s",
  trackCount: 1,
  ownedCount: 1,
  coverAlbumIds: [],
  coverUrls: [],
  faces: [],
} satisfies MusicMixSummary;

beforeEach(() => {
  fake = aFakeMusicPlayer();
  vi.stubGlobal(
    "fetch",
    answerMusicRequests({ "/api/music/mixes/decade-2020": { ...MIX, tracks: [aTrack(1)] } }),
  );
});

describe("MixShelf", () => {
  it("plays a mix straight from the shelf, saying it came from that mix", async () => {
    renderInAnAddress(<MixShelf heading="Made for you" mixes={[MIX]} />);

    await userEvent.click(screen.getByRole("button", { name: "Play 2020s Mix" }));

    await waitFor(() => {
      expect(fake.player.play).toHaveBeenCalledWith([aTrack(1)], 0, {
        source: { kind: "tracks", id: "decade-2020", name: "2020s Mix", isMix: true },
      });
    });
  });

  it("says how much of a mix reaching beyond the library is in it", () => {
    renderInAnAddress(
      <MixShelf heading="Made for you" mixes={[{ ...MIX, trackCount: 30, ownedCount: 12 }]} />,
    );

    expect(screen.getByText("Music from the 2020s · 12 of 30 in your library")).toBeInTheDocument();
  });

  it("says nothing of the library for a mix the library holds whole", () => {
    renderInAnAddress(<MixShelf heading="Made for you" mixes={[MIX]} />);

    expect(screen.getByText("Music from the 2020s")).toBeInTheDocument();
  });
});
