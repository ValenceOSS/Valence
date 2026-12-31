import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { aFakeMusicPlayer } from "@ValenceClient/testing/aFakeMusicPlayer";
import { aTrack } from "@ValenceClient/testing/aTrack";
import { PlayAndShuffle } from "@ValenceScreens/components/MusicPage/components/PlayAndShuffle/PlayAndShuffle";

vi.mock("@ValenceClient/music/theMusicPlayer", () => ({
  theMusicPlayer: () => fake.player,
}));

let fake = aFakeMusicPlayer();

const SOURCE = { kind: "tracks", id: "mix", name: "Mix" } as const;

beforeEach(() => {
  fake = aFakeMusicPlayer();
});

describe("PlayAndShuffle", () => {
  it("waits while there is nothing to play", () => {
    render(<PlayAndShuffle tracks={[]} source={SOURCE} playLabel="Play" shuffleLabel="Shuffle" />);

    expect(screen.getByRole("button", { name: "Play" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Shuffle" })).toBeDisabled();
  });

  it("leaves nothing to shuffle in a list meant to be heard in order", () => {
    render(
      <PlayAndShuffle
        tracks={[aTrack(1)]}
        source={SOURCE}
        playLabel="Play"
        shuffleLabel="Shuffle"
        isOrdered
      />,
    );

    expect(screen.getByRole("button", { name: "Shuffle" })).toBeDisabled();
  });
});
