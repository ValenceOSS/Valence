import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MediaPlayer } from './MediaPlayer';

const pictureOf = () => document.querySelector('video') ?? document.createElement('video');

const pausedOf = new WeakMap<HTMLMediaElement, boolean>();

const played = vi.fn();

beforeEach(() => {
  Object.defineProperty(HTMLMediaElement.prototype, 'textTracks', {
    configurable: true,
    value: Object.assign([], { addEventListener: vi.fn(), removeEventListener: vi.fn() }),
  });
  Object.defineProperty(HTMLMediaElement.prototype, 'paused', {
    configurable: true,
    get(this: HTMLMediaElement) {
      return pausedOf.get(this) ?? true;
    },
  });
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(function play(
    this: HTMLMediaElement,
  ) {
    played();
    pausedOf.set(this, false);
    this.dispatchEvent(new Event('play'));

    return Promise.resolve();
  });
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(function pause(
    this: HTMLMediaElement,
  ) {
    pausedOf.set(this, true);
    this.dispatchEvent(new Event('pause'));
  });
});

afterEach(() => {
  cleanup();
  played.mockReset();
  Reflect.deleteProperty(HTMLMediaElement.prototype, 'textTracks');
  Reflect.deleteProperty(HTMLMediaElement.prototype, 'paused');
  vi.restoreAllMocks();
  vi.useRealTimers();
});

const lengthen = (seconds: number) => {
  Object.defineProperty(pictureOf(), 'duration', { value: seconds, configurable: true });
  fireEvent(pictureOf(), new Event('durationchange'));
  fireEvent(pictureOf(), new Event('loadedmetadata'));
};

describe('MediaPlayer', () => {
  it('shows itself muted when its video is muted from outside, such as to start playing', () => {
    render(<MediaPlayer label="Clip" src="clip.mp4" />);

    const video = document.querySelector('video');

    if (video === null) {
      throw new Error('no video');
    }

    video.muted = true;
    fireEvent(video, new Event('volumechange'));

    expect(screen.getByRole('button', { name: 'Unmute' })).toBeInTheDocument();
  });

  it('names itself and shows what is playing', () => {
    render(<MediaPlayer label="Arrival" detail="2016 · 1h 56m" src="/arrival.mp4" />);

    expect(screen.getByRole('region', { name: 'Arrival' })).toBeInTheDocument();
    expect(screen.getByText('2016 · 1h 56m')).toBeInTheDocument();
    expect(pictureOf()).toHaveAttribute('src', '/arrival.mp4');
  });

  it('plays and pauses from its button, the picture and the keyboard', () => {
    render(<MediaPlayer label="Arrival" src="/arrival.mp4" />);

    fireEvent.click(screen.getAllByRole('button', { name: 'Play' })[1] ?? document.body);

    expect(screen.getAllByRole('button', { name: 'Pause' }).length).toBe(2);

    fireEvent.click(screen.getAllByRole('button', { name: 'Pause' })[0] ?? document.body);

    expect(screen.getAllByRole('button', { name: 'Play' }).length).toBe(2);

    fireEvent.keyDown(screen.getByRole('region', { name: 'Arrival' }), { key: 'k' });

    expect(screen.getAllByRole('button', { name: 'Pause' }).length).toBe(2);
  });

  it('jumps back and ahead, and moves to where the bar is set', () => {
    render(<MediaPlayer label="Arrival" src="/arrival.mp4" />);
    lengthen(600);

    fireEvent.click(screen.getByRole('button', { name: 'Ahead 10 seconds' }));
    expect(pictureOf().currentTime).toBe(10);

    fireEvent.keyDown(screen.getByRole('region', { name: 'Arrival' }), { key: 'ArrowRight' });
    expect(pictureOf().currentTime).toBe(20);

    fireEvent.click(screen.getByRole('button', { name: 'Back 10 seconds' }));
    expect(pictureOf().currentTime).toBe(10);

    fireEvent.keyDown(screen.getByRole('region', { name: 'Arrival' }), { key: 'ArrowLeft' });
    fireEvent.keyDown(screen.getByRole('region', { name: 'Arrival' }), { key: 'ArrowLeft' });
    expect(pictureOf().currentTime).toBe(0);
    expect(screen.getByRole('button', { name: 'Show the time left' })).toHaveTextContent('/ 10:00');
  });

  it('mutes, unmutes, and turns the sound up and down', () => {
    render(<MediaPlayer label="Arrival" src="/arrival.mp4" />);

    fireEvent.click(screen.getByRole('button', { name: 'Mute' }));
    expect(pictureOf().muted).toBe(true);

    fireEvent.keyDown(screen.getByRole('region', { name: 'Arrival' }), { key: 'm' });
    expect(pictureOf().muted).toBe(false);

    fireEvent.keyDown(screen.getByRole('region', { name: 'Arrival' }), { key: 'ArrowDown' });
    expect(pictureOf().volume).toBeCloseTo(0.9);

    fireEvent.keyDown(screen.getByRole('region', { name: 'Arrival' }), { key: 'ArrowUp' });
    expect(pictureOf().volume).toBeCloseTo(1);
  });

  it('leaves keys it has no use for, and keys meant for its controls, alone', () => {
    render(<MediaPlayer label="Arrival" src="/arrival.mp4" />);

    fireEvent.keyDown(screen.getByRole('region', { name: 'Arrival' }), { key: 'q' });
    fireEvent.keyDown(screen.getByRole('button', { name: 'Mute' }), { key: 'k' });

    expect(screen.getAllByRole('button', { name: 'Play' }).length).toBe(2);
  });

  it('goes full screen and comes back', () => {
    const requestFullscreen = vi.fn(() => Promise.resolve());
    const exitFullscreen = vi.fn(() => Promise.resolve());

    render(<MediaPlayer label="Arrival" src="/arrival.mp4" />);

    const frame = screen.getByRole('region', { name: 'Arrival' });

    Object.defineProperty(frame, 'requestFullscreen', { value: requestFullscreen });
    Object.defineProperty(document, 'exitFullscreen', {
      value: exitFullscreen,
      configurable: true,
    });

    fireEvent.click(screen.getByRole('button', { name: 'Full screen' }));
    expect(requestFullscreen).toHaveBeenCalled();

    Object.defineProperty(document, 'fullscreenElement', { value: frame, configurable: true });
    fireEvent(document, new Event('fullscreenchange'));

    fireEvent.keyDown(frame, { key: 'f' });
    expect(exitFullscreen).toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Leave full screen' })).toBeInTheDocument();

    Object.defineProperty(document, 'fullscreenElement', { value: null, configurable: true });
  });

  it('rests its controls while playing and the pointer is still', () => {
    vi.useFakeTimers();
    render(<MediaPlayer label="Arrival" src="/arrival.mp4" />);

    const frame = screen.getByRole('region', { name: 'Arrival' });

    fireEvent.click(screen.getAllByRole('button', { name: 'Play' })[0] ?? document.body);
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(frame).toHaveAttribute('data-resting', '');

    fireEvent.pointerMove(frame);
    expect(frame).not.toHaveAttribute('data-resting');
  });

  it('shows a live programme with a badge and how far through it is, and no bar to move', () => {
    render(
      <MediaPlayer
        label="Gotham Nights"
        detail="2 · Northlight"
        isLive
        live={{ startsAt: 0, endsAt: 100 * 60_000, now: 25 * 60_000 }}
        liveLabel="On air"
      />,
    );

    expect(screen.getByText('On air')).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: 'Programme' })).toHaveAttribute(
      'aria-valuenow',
      String(25 * 60_000),
    );
    expect(screen.getByText('75 min left')).toBeInTheDocument();
    expect(screen.queryByRole('slider', { name: 'Position' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Ahead 10 seconds' })).not.toBeInTheDocument();

    fireEvent.keyDown(screen.getByRole('region', { name: 'Gotham Nights' }), { key: 'ArrowRight' });
    expect(pictureOf().currentTime).toBe(0);
  });

  it('says it is getting ready while the caller is, and plays when it is told to', () => {
    const { rerender } = render(<MediaPlayer label="Arrival" isWaiting startsPlaying />);

    expect(screen.getByRole('status', { name: 'Loading' })).toBeInTheDocument();
    expect(played).not.toHaveBeenCalled();

    rerender(<MediaPlayer label="Arrival" startsPlaying />);
    expect(played).toHaveBeenCalled();
  });

  it('hands the picture to a caller that attaches a stream, and tells them it ended', () => {
    const videoRef = createRef<HTMLVideoElement>();
    const onEnded = vi.fn();
    const { unmount } = render(
      <MediaPlayer label="Arrival" videoRef={videoRef} onEnded={onEnded} />,
    );

    expect(videoRef.current).toBe(pictureOf());

    fireEvent(pictureOf(), new Event('ended'));
    expect(onEnded).toHaveBeenCalled();

    unmount();
    expect(videoRef.current).toBeNull();
  });

  it('stays as it was when the browser refuses to play or to go full screen', async () => {
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(() =>
      Promise.reject(new Error('NotAllowedError')),
    );
    render(<MediaPlayer label="Arrival" src="/arrival.mp4" startsPlaying />);

    const frame = screen.getByRole('region', { name: 'Arrival' });

    Object.defineProperty(frame, 'requestFullscreen', {
      value: () => Promise.reject(new Error('NotAllowedError')),
    });
    Object.defineProperty(document, 'exitFullscreen', {
      value: () => Promise.reject(new Error('NotAllowedError')),
      configurable: true,
    });

    await act(async () => {
      fireEvent.click(screen.getAllByRole('button', { name: 'Play' })[0] ?? document.body);
      fireEvent.click(screen.getByRole('button', { name: 'Full screen' }));
      Object.defineProperty(document, 'fullscreenElement', { value: frame, configurable: true });
      fireEvent.click(screen.getByRole('button', { name: 'Full screen' }));
      await Promise.resolve();
    });

    Object.defineProperty(document, 'fullscreenElement', { value: null, configurable: true });
    expect(screen.getAllByRole('button', { name: 'Play' }).length).toBe(2);
  });

  it('shows the time played, or the time left when its clock is pressed', () => {
    render(<MediaPlayer label="Arrival" src="/arrival.mp4" />);
    lengthen(60);
    fireEvent.click(screen.getByRole('button', { name: 'Ahead 10 seconds' }));

    expect(screen.getByRole('button', { name: 'Show the time left' })).toHaveTextContent(
      '0:10 / 1:00',
    );

    fireEvent.click(screen.getByRole('button', { name: 'Show the time left' }));

    expect(screen.getByRole('button', { name: 'Show the time played' })).toHaveTextContent(
      '-0:50 / 1:00',
    );
  });

  it('shows a live channel with no programme known as simply live', () => {
    render(<MediaPlayer label="Parliament" isLive />);

    expect(screen.getByText('Live')).toBeInTheDocument();
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
  });

  it('holds anything more at the end of its controls', () => {
    render(<MediaPlayer label="Arrival" actions={<span>Record</span>} />);

    expect(screen.getByText('Record')).toBeInTheDocument();
  });

  it('covers the picture with what the caller says, and holds still while disabled', () => {
    render(<MediaPlayer label="Northlight" isLive isDisabled cover={<span>Tuning in</span>} />);

    expect(screen.getByText('Tuning in')).toBeInTheDocument();
    expect(screen.getByText('Northlight', { selector: 'p' }).parentElement).not.toBeVisible();
    expect(screen.getByText('Tuning in').parentElement).not.toHaveAttribute('data-over-picture');
    fireEvent.keyDown(screen.getByRole('region', { name: 'Northlight' }), { key: ' ' });
    expect(played).not.toHaveBeenCalled();
  });

  it('frames a page in place of the picture for a channel only another player can play', () => {
    render(<MediaPlayer label="Northlight" isLive embedSrc="https://example.test/live" />);

    expect(screen.getByTitle('Northlight')).toHaveAttribute('src', 'https://example.test/live');
    expect(pictureOf()).toHaveClass('hidden');
  });

  it('follows a timeline the caller keeps, and asks them to move through it', () => {
    const onSeek = vi.fn();

    render(
      <MediaPlayer
        label="Gotham Nights"
        src="/gotham.mp4"
        timeline={{ position: 600, duration: 3600, onSeek }}
      />,
    );

    expect(screen.getByRole('button', { name: 'Show the time left' })).toHaveTextContent(
      '10:00 / 1:00:00',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Back 10 seconds' }));
    expect(onSeek).toHaveBeenCalledWith(590);
  });

  it('sets a display name so devtools can identify it', () => {
    expect(MediaPlayer.displayName).toBe('MediaPlayer');
  });
});
