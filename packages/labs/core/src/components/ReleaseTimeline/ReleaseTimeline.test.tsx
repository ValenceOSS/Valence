import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ReleaseTimeline } from './ReleaseTimeline';

const ROWS = [
  {
    id: 'severance',
    title: 'Severance',
    detail: 'S02E03 – S02E05',
    state: { label: 'Wanted', tone: 'info' as const },
    releases: [
      { id: 'e3', date: '2026-12-15', label: 'S02E03' },
      { id: 'e4', date: '2026-12-22', label: 'S02E04' },
      { id: 'e5', date: '2026-12-29', label: 'S02E05' },
    ],
  },
  {
    id: 'arrival',
    title: 'Arrival',
    detail: 'Film',
    releases: [{ id: 'film', date: '2026-12-18', label: 'Film' }],
  },
  {
    id: 'far-off',
    title: 'Far Off',
    releases: [{ id: 'later', date: '2027-06-01', label: 'S01E01' }],
  },
];

const draw = (more: Partial<Parameters<typeof ReleaseTimeline>[0]> = {}) =>
  render(
    <ReleaseTimeline
      label="Releases"
      rows={ROWS}
      from="2026-12-01"
      until="2027-01-31"
      today="2026-12-22"
      onOpen={() => {}}
      locale="en-GB"
      {...more}
    />,
  );

describe('ReleaseTimeline', () => {
  it('lists every show as a row', () => {
    draw();
    expect(screen.getByRole('region', { name: 'Releases' })).toBeInTheDocument();
    expect(screen.getAllByRole('group', { name: /Severance|Arrival|Far Off/ })).toHaveLength(3);
  });

  it('draws a show’s run as a bar that reads out each release and its day', async () => {
    const onOpen = vi.fn();
    draw({ onOpen });
    await userEvent.click(
      screen.getByRole('button', {
        name: 'Severance: S02E03, Tuesday 15 December; S02E04, Tuesday 22 December; S02E05, Tuesday 29 December',
      }),
    );
    expect(onOpen).toHaveBeenCalledWith('severance');
  });

  it('opens a show from its name at the side too', async () => {
    const onOpen = vi.fn();
    draw({ onOpen });
    await userEvent.click(screen.getByRole('button', { name: 'Arrival, Film' }));
    expect(onOpen).toHaveBeenCalledWith('arrival');
  });

  it('draws no bar for a show with nothing out in the days shown', () => {
    draw();
    expect(
      within(screen.getByRole('group', { name: 'Far Off' })).getAllByRole('button'),
    ).toHaveLength(1);
  });

  it('marks today on the ruler and names the months', () => {
    draw();
    expect(screen.getByTitle('Tuesday 22 December')).toHaveAttribute('data-today');
    expect(screen.getByText('December')).toBeInTheDocument();
    expect(screen.getByText('January 2027')).toBeInTheDocument();
  });

  it('shows a month at a glance when asked, naming only Mondays and today', async () => {
    draw();
    expect(screen.getByTitle('Wednesday 23 December')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Months' }));
    expect(screen.getByRole('button', { name: 'Months' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByTitle('Wednesday 23 December')).not.toBeInTheDocument();
    expect(screen.getByTitle('Monday 4 January')).toBeInTheDocument();
  });

  it('turns back to today when asked', async () => {
    const scrollTo = vi.fn();
    Element.prototype.scrollTo = scrollTo;
    draw();
    await userEvent.click(screen.getByRole('button', { name: 'Today' }));
    expect(scrollTo).toHaveBeenLastCalledWith({ left: 18 * 44, behavior: 'smooth' });
  });

  it('shows what it is given under the ruler when there are no shows', () => {
    draw({ rows: [], empty: <p>No releases on these dates</p> });
    const said = screen.getByText('No releases on these dates');
    expect(said).toBeInTheDocument();
    expect(said.closest('[data-empty]')).toHaveClass('z-40', 'backdrop-blur-md');
  });

  it('runs the side column the whole height, below the last show too', () => {
    const { container } = draw();
    const side = container.querySelector('[data-side]');
    expect(side).toHaveClass('sticky', 'row-start-1');
    expect(side?.parentElement).toHaveClass('min-h-full');
  });

  it('sets a display name so devtools can identify it', () => {
    expect(ReleaseTimeline.displayName).toBe('ReleaseTimeline');
  });
});
