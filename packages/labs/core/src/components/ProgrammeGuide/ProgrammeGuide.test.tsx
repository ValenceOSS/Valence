import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ProgrammeGuide } from './ProgrammeGuide';
import { GUIDE_SIZES } from './GUIDE_SIZES';

const MINUTE_MS = 60_000;

const FROM = 0;

const NOW = 90 * MINUTE_MS;

const CHANNELS = [
  { id: 'one', name: 'Harbour One' },
  { id: 'two', name: 'Northlight', logo: '/logos/northlight.png' },
  { id: 'news', name: 'Parliament', isUnavailable: true },
];

const PROGRAMMES = [
  {
    id: 'a',
    channelId: 'one',
    title: 'Morning Tide',
    startsAt: 60 * MINUTE_MS,
    endsAt: 120 * MINUTE_MS,
  },
  {
    id: 'b',
    channelId: 'one',
    title: 'The Long Field',
    startsAt: 120 * MINUTE_MS,
    endsAt: 210 * MINUTE_MS,
  },
  {
    id: 'c',
    channelId: 'two',
    title: 'Late Desk',
    startsAt: 30 * MINUTE_MS,
    endsAt: 60 * MINUTE_MS,
  },
  {
    id: 'd',
    channelId: 'two',
    title: 'Gotham Nights',
    startsAt: 80 * MINUTE_MS,
    endsAt: 102 * MINUTE_MS,
  },
];

const guide = (props: Partial<Parameters<typeof ProgrammeGuide>[0]> = {}) => (
  <ProgrammeGuide
    label="Guide"
    channels={CHANNELS}
    programmes={PROGRAMMES}
    from={FROM}
    until={FROM + 4 * 60 * MINUTE_MS}
    now={NOW}
    onChoose={vi.fn()}
    timeOf={(at) => `${(at / MINUTE_MS).toString()}m`}
    {...props}
  />
);

afterEach(() => {
  vi.restoreAllMocks();
});

describe('ProgrammeGuide', () => {
  it('is a region named for what it is', () => {
    render(guide());

    expect(screen.getByRole('region', { name: 'Guide' })).toBeInTheDocument();
  });

  it('puts each channel on a row as its logo, or its name', () => {
    const { container } = render(guide());

    const one = screen.getByRole('group', { name: 'Harbour One' });

    expect(within(one).getByText('Harbour One')).toBeInTheDocument();
    expect(container.querySelectorAll('img[src="/logos/northlight.png"]').length).toBe(1);
  });

  it('says how long is left of what is on, and when the rest start', () => {
    render(guide());

    expect(
      screen.getByRole('button', { name: 'Morning Tide, 60m – 120m · 30 min left' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'The Long Field, 120m – 210m' })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Gotham Nights, 80m – 102m · 12 min left' }),
    ).toBeInTheDocument();
  });

  it('fills what is playing and dims what has finished', () => {
    render(guide({ playingId: 'two' }));

    expect(
      screen.getByRole('button', { name: 'Gotham Nights, 80m – 102m · 12 min left' }).parentElement,
    ).toHaveAttribute('data-playing', '');
    expect(
      screen.getByRole('button', { name: 'Late Desk, 30m – 60m' }).parentElement,
    ).toHaveAttribute('data-over', '');
    expect(
      screen.getByRole('group', { name: 'Northlight' }).querySelector('[data-playing]'),
    ).not.toBeNull();
  });

  it('says a channel the guide knows nothing of is live without one', () => {
    render(guide({ noGuideLabel: 'On air, no listings' }));

    expect(
      within(screen.getByRole('group', { name: 'Parliament' })).getByRole('button', {
        name: 'On air, no listings',
      }),
    ).toBeInTheDocument();
  });

  it('plays a channel pressed by its name or by any of its programmes', () => {
    const onChoose = vi.fn();

    render(guide({ onChoose, watchLabel: (name) => `Play ${name}` }));

    fireEvent.click(screen.getByRole('button', { name: 'Play Northlight' }));
    fireEvent.click(screen.getByRole('button', { name: 'The Long Field, 120m – 210m' }));
    fireEvent.click(screen.getByRole('button', { name: 'Live · no guide' }));

    expect(onChoose.mock.calls).toEqual([['two'], ['one'], ['news']]);
  });

  it('marks the time now with a line through the rows, and the time on the ruler', () => {
    const { container } = render(guide());
    const lines = container.querySelectorAll('.bg-primary.w-0\\.5');

    expect(lines.length).toBe(CHANNELS.length + 1);
    expect(lines[0]).toHaveStyle({ left: `${(1.5 * GUIDE_SIZES.hour).toString()}px` });
    expect(screen.getAllByText('90m').length).toBeGreaterThan(0);
  });

  it('marks no time when now is outside the hours shown', () => {
    const { container } = render(guide({ now: 10 * 60 * MINUTE_MS }));

    expect(container.querySelector('.bg-primary.w-0\\.5')).toBeNull();
  });

  it('fades a time on the ruler as it scrolls under the channels', () => {
    render(guide());

    const region = screen.getByRole('region', { name: 'Guide' });

    expect(screen.getByText('0m').closest('[data-under]')).not.toBeNull();
    expect(screen.getByText('180m').closest('[data-under]')).toBeNull();
    expect(screen.getByText('120m').closest('[data-under]')).toBeNull();
    expect(screen.getAllByText('90m')[0]?.closest('[data-under]')).not.toBeNull();

    Object.defineProperty(region, 'scrollLeft', {
      value: 3 * GUIDE_SIZES.hour,
      configurable: true,
    });
    fireEvent.scroll(region);

    expect(screen.getByText('180m').closest('[data-under]')).not.toBeNull();
  });

  it('opens a little before now, and offers a way back to now once it is out of view', () => {
    const scrollTo = vi.fn();

    render(guide());

    const region = screen.getByRole('region', { name: 'Guide' });

    Object.defineProperty(region, 'scrollTo', { value: scrollTo });

    expect(region.scrollLeft).toBe(((90 - 20) / 60) * GUIDE_SIZES.hour);
    expect(screen.queryByRole('button', { name: 'Now' })).toBeNull();

    region.scrollLeft = 4 * GUIDE_SIZES.hour;
    fireEvent.scroll(region);

    fireEvent.click(screen.getByRole('button', { name: 'Now' }));

    expect(scrollTo).toHaveBeenCalledWith({
      left: ((90 - 20) / 60) * GUIDE_SIZES.hour,
      behavior: 'smooth',
    });
  });

  it('points the way back to now when it lies ahead, and holds what the caller puts in its corner', () => {
    render(guide({ now: FROM + 230 * MINUTE_MS, corner: <span>Find</span> }));

    const region = screen.getByRole('region', { name: 'Guide' });

    region.scrollLeft = 0;
    fireEvent.scroll(region);

    expect(screen.getByRole('button', { name: 'Now' })).toBeInTheDocument();
    expect(screen.getByText('Find')).toBeInTheDocument();
  });

  it('brings the channel kept in view to the middle, and follows it only when it is out of sight', () => {
    const many = Array.from({ length: 40 }, (_, index) => ({
      id: `c${index.toString()}`,
      name: `Channel ${index.toString()}`,
    }));
    const scrollTo = vi.fn();

    Object.defineProperty(HTMLElement.prototype, 'scrollTo', {
      value: scrollTo,
      configurable: true,
    });

    const { rerender } = render(guide({ channels: many, programmes: [], inViewId: 'c20' }));
    const middle = (index: number) =>
      Math.max(
        GUIDE_SIZES.ruler +
          index * GUIDE_SIZES.row -
          (800 + GUIDE_SIZES.ruler - GUIDE_SIZES.row) / 2,
        0,
      );

    expect(scrollTo).toHaveBeenLastCalledWith({ top: middle(20), behavior: 'instant' });

    const region = screen.getByRole('region', { name: 'Guide' });

    region.scrollTop = middle(20);
    rerender(guide({ channels: many, programmes: [], inViewId: 'c21' }));
    expect(scrollTo).toHaveBeenCalledTimes(1);

    rerender(guide({ channels: many, programmes: [], inViewId: 'c39' }));
    expect(scrollTo).toHaveBeenLastCalledWith({ top: middle(39), behavior: 'smooth' });

    rerender(guide({ channels: many, programmes: [], inViewId: 'gone' }));
    expect(scrollTo).toHaveBeenCalledTimes(2);

    Reflect.deleteProperty(HTMLElement.prototype, 'scrollTo');
  });

  it('says why under its ruler when there are no channels, keeping its corner', () => {
    render(guide({ channels: [], corner: <span>Find</span>, empty: <p>Nothing matches</p> }));

    expect(screen.getByText('Nothing matches')).toBeInTheDocument();
    expect(screen.getByText('Find')).toBeInTheDocument();
  });

  it('draws only the rows near the view', () => {
    const many = Array.from({ length: 200 }, (_, index) => ({
      id: `c${index.toString()}`,
      name: `Channel ${index.toString()}`,
    }));

    render(guide({ channels: many, programmes: [] }));

    expect(screen.queryByRole('group', { name: 'Channel 0' })).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Channel 150' })).not.toBeInTheDocument();

    const region = screen.getByRole('region', { name: 'Guide' });

    Object.defineProperty(region, 'scrollTop', { value: 150 * GUIDE_SIZES.row });
    fireEvent.scroll(region);

    expect(screen.queryByRole('group', { name: 'Channel 150' })).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Channel 0' })).not.toBeInTheDocument();
  });

  it('writes clock times the reader’s way unless told otherwise', () => {
    render(guide({ timeOf: undefined }));

    expect(
      screen.getAllByText(
        new Date(30 * MINUTE_MS).toLocaleTimeString(undefined, {
          hour: '2-digit',
          minute: '2-digit',
        }),
      ).length,
    ).toBeGreaterThan(0);
  });

  it('sets a display name so devtools can identify it', () => {
    expect(ProgrammeGuide.displayName).toBe('ProgrammeGuide');
  });
});
