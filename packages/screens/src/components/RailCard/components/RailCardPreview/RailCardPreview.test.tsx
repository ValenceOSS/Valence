import { act, render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { RailCardPreview } from "@ValenceScreens/components/RailCard/components/RailCardPreview/RailCardPreview";

const heard = vi.hoisted(() => {
  const said: { playing: (playing: boolean) => void } = { playing: () => undefined };

  return said;
});

vi.mock("@ValenceScreens/components/MediaPreview/MediaPreview", () => ({
  MediaPreview: ({ onPlayingChange }: { onPlayingChange: (playing: boolean) => void }) => {
    heard.playing = onPlayingChange;

    return <span data-testid="preview" />;
  },
}));

describe("RailCardPreview", () => {
  it("fades the still once the preview plays, and the logo a moment after", () => {
    vi.useFakeTimers();

    const animate = vi.fn();

    Object.defineProperty(Element.prototype, "animate", { configurable: true, value: animate });

    render(
      <RailCardPreview
        mediaId="heat"
        durationSeconds={600}
        backdropUrl="/wide.jpg"
        stillUrl="/still.jpg"
        coversOpening
        logoUrl="/logo.png"
      />,
    );

    act(() => {
      heard.playing(false);
      heard.playing(true);
    });

    expect(animate).toHaveBeenCalledTimes(1);

    act(() => {
      vi.advanceTimersByTime(600);
    });

    expect(animate).toHaveBeenCalledTimes(2);
    vi.useRealTimers();
  });
});
