import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SHOWCASE_TUNING } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/SHOWCASE_TUNING';
import { LiveFeature } from './LiveFeature';

const heard = vi.hoisted(() => vi.fn());

vi.mock('@ValenceScreens/components/LiveTvPage/LiveTvPage', () => ({
  LiveTvPage: () => <video aria-label="On now" onPlaying={heard} />,
}));

vi.mock(
  '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/showcaseStillAt',
  () => ({ showcaseStillAt: () => '/showcase/still.webp' }),
);

describe('LiveFeature', () => {
  afterEach(() => {
    heard.mockClear();
  });

  it('holds up a still as though it were playing once a channel is tuned to', () => {
    render(<LiveFeature />);

    const player = screen.getByLabelText<HTMLVideoElement>('On now');

    expect(player.poster).toBe('');

    window.dispatchEvent(new Event(SHOWCASE_TUNING));

    expect(player.poster).toContain('/showcase/still.webp');
    expect(player.readyState).toBe(4);
    expect(heard).toHaveBeenCalledTimes(1);
  });

  it('stops listening once it is gone', () => {
    const { unmount } = render(<LiveFeature />);

    unmount();
    window.dispatchEvent(new Event(SHOWCASE_TUNING));

    expect(heard).not.toHaveBeenCalled();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(LiveFeature.displayName).toBe('LiveFeature');
  });
});
