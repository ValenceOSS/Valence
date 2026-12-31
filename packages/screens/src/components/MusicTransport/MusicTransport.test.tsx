import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { startQueue } from "@ValenceClient/music/playQueue";
import { aFakeMusicPlayer } from "@ValenceClient/testing/aFakeMusicPlayer";
import { aTrack } from "@ValenceClient/testing/aTrack";
import { setListeningParty } from "@ValenceClient/party/listeningParty";
import { MusicTransport } from "@ValenceScreens/components/MusicTransport/MusicTransport";
import type { WhatIsPlaying } from "@ValenceClient/music/useWhatIsPlaying";

const TRACK = aTrack(1);

const SHOWN: WhatIsPlaying = {
  trackId: TRACK.id,
  title: TRACK.title,
  artists: TRACK.artists,
  albumId: TRACK.album.id,
  albumTitle: TRACK.album.title,
  hasArtwork: true,
  positionSeconds: 65,
  durationSeconds: 201,
  isPlaying: true,
  isLoading: false,
  volume: 0.5,
  remote: null,
};

const playing = () =>
  aFakeMusicPlayer({ queue: startQueue([TRACK, aTrack(2)], 0), current: TRACK, isPlaying: true });

afterEach(() => {
  setListeningParty(null);
});

describe("MusicTransport", () => {
  it("says in the immersive look how long is gone and how long is left", () => {
    const { player } = playing();

    render(<MusicTransport state={player.read()} shown={SHOWN} player={player} look="immersive" />);

    expect(screen.getByText("-2:16").previousElementSibling).toHaveTextContent("1:05");
    expect(screen.getByRole("button", { name: "Shuffle" })).toBeInTheDocument();
  });

  it("goes to a new place in the song once, when the scrubber is settled on", async () => {
    const { player } = playing();

    render(<MusicTransport state={player.read()} shown={SHOWN} player={player} />);

    act(() => {
      screen.getByRole("slider", { name: "Song position" }).focus();
    });
    await userEvent.keyboard("{ArrowRight}");

    expect(player.seek).toHaveBeenCalledTimes(1);
    expect(player.seek).toHaveBeenCalledWith(66);
  });
});
