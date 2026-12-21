import { act, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { RailCardPreview } from './RailCardPreview';

const heard = vi.hoisted(() => {
  const said: { playing: (playing: boolean) => void } = { playing: () => undefined };

  return said;
});

vi.mock('@ValenceScreens/components/MediaPreview/MediaPreview', () => ({
  MediaPreview: ({ onPlayingChange }: { onPlayingChange: (playing: boolean) => void }) => {
    heard.playing = onPlayingChange;

    return <span data-testid="preview" />;
  },
}));

describe('RailCardPreview', () => {
  it('lays the still it opened from over the preview, with the logo on top', () => {
    const { container, getByTestId } = render(
      <RailCardPreview
        mediaId="heat"
        durationSeconds={600}
        backdropUrl="/wide.jpg"
        stillUrl="/still.jpg"
        coversOpening
        logoUrl="/logo.png"
      />,
    );

    expect(getByTestId('preview')).toBeInTheDocument();
    expect(container.querySelector('img[src="/still.jpg"]')).not.toHaveClass('opacity-0');
    expect(container.querySelector('img[src="/logo.png"]')).toBeInTheDocument();
  });

  it('keeps the still out of sight where it does not cover the opening', () => {
    const { container } = render(
      <RailCardPreview
        mediaId="heat"
        durationSeconds={600}
        backdropUrl={null}
        stillUrl="/poster.jpg"
        coversOpening={false}
      />,
    );

    expect(container.querySelector('img[src="/poster.jpg"]')).toHaveClass('opacity-0');
  });

  it('fades the still once the preview plays, and the logo a moment after', () => {
    vi.useFakeTimers();

    const animate = vi.fn();

    Object.defineProperty(Element.prototype, 'animate', { configurable: true, value: animate });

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

  it('sets a display name so devtools can identify it', () => {
    expect(RailCardPreview.displayName).toBe('RailCardPreview');
  });
});
