import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MediaPlayerControls } from "@ValenceLabs/core/components/MediaPlayerControls/MediaPlayerControls";
import type { MediaPlayerControlsProps } from "@ValenceLabs/core/components/MediaPlayerControls/MediaPlayerControls.types";

const controls = (more: Partial<MediaPlayerControlsProps> = {}) => {
  const handlers = {
    onTogglePlay: vi.fn(),
    onSeek: vi.fn(),
    onVolumeChange: vi.fn(),
    onToggleMute: vi.fn(),
    onToggleFullScreen: vi.fn(),
    onToggleRemaining: vi.fn(),
  };
  render(
    <MediaPlayerControls
      isPlaying={false}
      position={100}
      duration={600}
      volume={1}
      isMuted={false}
      isFullScreen={false}
      {...handlers}
      {...more}
    />,
  );

  return handlers;
};

describe("MediaPlayerControls", () => {
  it("plays, jumps either way by its jump and goes full screen through the caller", () => {
    const handlers = controls({ jump: 15, labels: { back: "Back 15", ahead: "Ahead 15" } });
    fireEvent.click(screen.getByRole("button", { name: "Play" }));
    fireEvent.click(screen.getByRole("button", { name: "Back 15" }));
    fireEvent.click(screen.getByRole("button", { name: "Ahead 15" }));
    fireEvent.click(screen.getByRole("button", { name: "Full screen" }));
    expect(handlers.onTogglePlay).toHaveBeenCalled();
    expect(handlers.onSeek).toHaveBeenNthCalledWith(1, 85);
    expect(handlers.onSeek).toHaveBeenNthCalledWith(2, 115);
    expect(handlers.onToggleFullScreen).toHaveBeenCalled();
  });

  it("shows the time left when asked, and the chapter playing", () => {
    controls({
      isShowingRemaining: true,
      chapters: [
        { start: 0, title: "Opening" },
        { start: 60, title: "Landing" },
      ],
    });
    expect(screen.getByText("-8:20")).toBeInTheDocument();
    expect(screen.getByText("Landing")).toBeInTheDocument();
  });

  it("holds the caller’s own controls and says it is live instead of offering a way through", () => {
    controls({ isLive: true, actions: <button type="button">Record</button> });
    expect(screen.getByText("Live")).toBeInTheDocument();
    expect(screen.queryByRole("slider", { name: "Position" })).toBeNull();
    expect(screen.getByRole("button", { name: "Record" })).toBeInTheDocument();
  });

  it("hands a jump to the caller where it moves through by itself", () => {
    const onJump = vi.fn();
    const handlers = controls({ onJump });
    fireEvent.click(screen.getByRole("button", { name: "Back 10 seconds" }));
    expect(onJump).toHaveBeenCalledWith(-10);
    expect(handlers.onSeek).not.toHaveBeenCalled();
  });

  it("jumps by its jump from the arrow keys on the bar where the caller moves through by itself", () => {
    const onJump = vi.fn();
    controls({ onJump, jump: 15 });
    const bar = screen.getByRole("slider", { name: "Position" });
    fireEvent.keyDown(bar, { key: "ArrowRight" });
    fireEvent.keyDown(bar, { key: "ArrowLeft" });
    expect(onJump.mock.calls).toEqual([[15], [-15]]);
  });
});
