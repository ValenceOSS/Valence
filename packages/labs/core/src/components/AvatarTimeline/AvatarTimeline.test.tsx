import { render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AvatarTimeline } from './AvatarTimeline';

const crowd = (count: number, atSeconds = 600) =>
  Array.from({ length: count }, (_, index) => ({
    id: `p${index.toString()}`,
    atSeconds,
    name: `Person ${index.toString()}`,
    label: `Person ${index.toString()}, at 10:00`,
  }));

const timeline = (
  people = [
    { id: 'dan', atSeconds: 600, name: 'Dan', label: 'Dan, at 10:00' },
    { id: 'sam', atSeconds: 1800, name: 'Sam', label: 'Sam, at 30:00' },
  ],
) => (
  <AvatarTimeline
    label="Each member’s position in the party"
    durationSeconds={2400}
    filledSeconds={1200}
    people={people}
    elapsed="20:00"
    total="40:00"
  />
);

describe('AvatarTimeline', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('names the timeline and its bar for assistive technology', () => {
    render(timeline());

    expect(
      screen.getByRole('group', { name: 'Each member’s position in the party' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('progressbar', { name: 'Each member’s position in the party' }),
    ).toHaveAttribute('aria-valuenow', '1200');
  });

  it('draws everybody as an avatar that says who they are and where', () => {
    render(timeline());

    expect(screen.getByRole('img', { name: 'Dan, at 10:00' })).toHaveTextContent('D');
    expect(screen.getByRole('img', { name: 'Sam, at 30:00' })).toHaveTextContent('S');
  });

  it('places each person at the point they have reached', () => {
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(800);

    render(timeline());

    expect(screen.getByRole('img', { name: 'Dan, at 10:00' }).closest('span.absolute')).toHaveStyle(
      {
        left: '25%',
      },
    );
    expect(screen.getByRole('img', { name: 'Sam, at 30:00' }).closest('span.absolute')).toHaveStyle(
      {
        left: '75%',
      },
    );
  });

  it('keeps somebody at the very start wholly on the bar', () => {
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(400);

    render(timeline([{ id: 'dan', atSeconds: 0, name: 'Dan', label: 'Dan, at 0:00' }]));

    expect(screen.getByRole('img', { name: 'Dan, at 0:00' }).closest('span.absolute')).toHaveStyle({
      left: '4%',
    });
  });

  it('gathers people at the same point into an avatar group', () => {
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(400);

    render(timeline(crowd(3)));

    const group = screen.getByRole('group', { name: 'Person 0, Person 1, and Person 2' });

    expect(within(group).getAllByRole('img')).toHaveLength(3);
  });

  it('shows the first three of a big group and a count naming the rest', () => {
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(400);

    render(timeline(crowd(7)));

    expect(screen.getByRole('img', { name: 'Person 2, at 10:00' })).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: 'Person 3, at 10:00' })).not.toBeInTheDocument();
    expect(
      screen.getByRole('img', {
        name: 'Also here: Person 3, Person 4, Person 5, and Person 6',
      }),
    ).toHaveTextContent('+4');
  });

  it('shows all four of a group of four, with no count', () => {
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(400);

    render(timeline(crowd(4)));

    expect(screen.getByRole('img', { name: 'Person 3, at 10:00' })).toBeInTheDocument();
    expect(screen.queryByText(/^\+/)).not.toBeInTheDocument();
  });

  it('reads groups and counts out in the words it is given', () => {
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(400);

    render(
      <AvatarTimeline
        label="Party"
        durationSeconds={2400}
        filledSeconds={600}
        elapsed="10:00"
        total="40:00"
        alsoHereLabel={(names) => `${names.length.toString()} more`}
        groupLabel={(names) => `${names.length.toString()} together`}
        people={crowd(8)}
      />,
    );

    expect(screen.getByRole('group', { name: '8 together' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: '5 more' })).toBeInTheDocument();
  });

  it('places people before it is measured, as if on a bar of a usual width', () => {
    render(timeline());

    expect(screen.getByRole('img', { name: 'Dan, at 10:00' }).closest('span.absolute')).toHaveStyle(
      {
        left: '25%',
      },
    );
  });

  it('shows the time along, the time in all, and a status between them', () => {
    render(
      <AvatarTimeline
        label="Party"
        durationSeconds={2400}
        filledSeconds={600}
        elapsed="10:00"
        total="40:00"
        people={[]}
        status={<span>In sync</span>}
      />,
    );

    expect(screen.getByText('10:00')).toBeInTheDocument();
    expect(screen.getByText('40:00')).toBeInTheDocument();
    expect(screen.getByText('In sync')).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AvatarTimeline.displayName).toBe('AvatarTimeline');
  });
});
