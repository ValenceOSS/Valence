import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { MusicMiniPlayer } from "@ValenceScreens/components/MusicMiniPlayer/MusicMiniPlayer";
import type { WhatIsPlaying } from "@ValenceClient/music/useWhatIsPlaying";

const A_TRACK: WhatIsPlaying = {
  trackId: "a-track",
  title: "How Not To Drown",
  artists: [
    { id: "chvrches", name: "CHVRCHES" },
    { id: null, name: "Robert Smith" },
  ],
  albumId: "an-album",
  albumTitle: "Screen Violence",
  hasArtwork: true,
  positionSeconds: 12,
  durationSeconds: 331,
  isPlaying: true,
  isLoading: false,
  volume: 1,
  remote: null,
};

describe("MusicMiniPlayer", () => {
  it("offers to pause a track that is playing", () => {
    render(
      <MusicMiniPlayer shown={A_TRACK} onOpen={() => {}} onTogglePlay={() => {}} onClose={null} />,
    );

    expect(screen.getByRole("button", { name: "Pause" })).toBeInTheDocument();
  });

  it("offers to resume a track that is paused", () => {
    render(
      <MusicMiniPlayer
        shown={{ ...A_TRACK, isPlaying: false }}
        onOpen={() => {}}
        onTogglePlay={() => {}}
        onClose={null}
      />,
    );

    expect(screen.getByRole("button", { name: "Play" })).toBeInTheDocument();
  });

  it("stops the music and puts itself away when closed, without opening the full view", async () => {
    const actor = userEvent.setup();
    const onOpen = vi.fn();
    const onClose = vi.fn();

    render(
      <MusicMiniPlayer
        shown={{ ...A_TRACK, isPlaying: false }}
        onOpen={onOpen}
        onTogglePlay={() => {}}
        onClose={onClose}
      />,
    );

    await actor.click(screen.getByRole("button", { name: "Stop and close" }));

    expect(onClose).toHaveBeenCalledOnce();
    expect(onOpen).not.toHaveBeenCalled();
  });

  it("offers no close to somebody following another listener’s party", () => {
    render(
      <MusicMiniPlayer shown={A_TRACK} onOpen={() => {}} onTogglePlay={() => {}} onClose={null} />,
    );

    expect(screen.queryByRole("button", { name: "Stop and close" })).not.toBeInTheDocument();
  });
});
