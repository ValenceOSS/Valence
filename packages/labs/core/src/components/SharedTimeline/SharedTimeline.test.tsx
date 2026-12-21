import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SharedTimeline } from './SharedTimeline';

const face = (initial: string) => <span>{initial}</span>;

const TOGETHER = [
  { id: 'dan', atSeconds: 600, name: 'Dan', label: 'Dan, at 10:00', face: face('D') },
  { id: 'sam', atSeconds: 600, name: 'Sam', label: 'Sam, at 10:00', face: face('S') },
];

const timeline = (
  people = [
    { id: 'dan', atSeconds: 600, name: 'Dan', label: 'Dan, at 10:00', face: face('D') },
    { id: 'sam', atSeconds: 1200, name: 'Sam', label: 'Sam, at 20:00', face: face('S') },
  ],
) => (
  <SharedTimeline
    label="Each member’s position in the party"
    durationSeconds={2400}
    filledSeconds={1200}
    people={people}
    elapsed="20:00"
    total="40:00"
  />
);

describe('SharedTimeline', () => {
  it('names the bar for assistive technology', () => {
    render(timeline());

    expect(
      screen.getByRole('group', { name: 'Each member’s position in the party' }),
    ).toBeInTheDocument();
  });

  it('gives everybody a face that says who they are and where', () => {
    render(timeline());

    expect(screen.getByRole('img', { name: 'Dan, at 10:00' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Sam, at 20:00' })).toBeInTheDocument();
  });

  it('places each face at the point they have reached', () => {
    render(timeline());

    const dan = screen.getByRole('img', { name: 'Dan, at 10:00' }).closest('span[style]');

    expect(dan).toHaveStyle({ left: '25%' });
  });

  it('keeps somebody past the end, or before the start, on the bar', () => {
    render(
      timeline([
        { id: 'early', atSeconds: -30, name: 'Early', label: 'Early', face: face('E') },
        { id: 'late', atSeconds: 9000, name: 'Late', label: 'Late', face: face('L') },
      ]),
    );

    expect(screen.getByRole('img', { name: 'Early' }).closest('span[style]')).toHaveStyle({
      left: '0%',
    });
    expect(screen.getByRole('img', { name: 'Late' }).closest('span[style]')).toHaveStyle({
      left: '100%',
    });
  });

  it('counts the people folded away in a big group, naming them', () => {
    const offsetWidth = vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(300);

    render(
      timeline(
        Array.from({ length: 9 }, (_, index) => ({
          id: `person${index.toString()}`,
          atSeconds: 600,
          name: `Person ${index.toString()}`,
          label: `Person ${index.toString()}`,
          face: face('P'),
        })),
      ),
    );

    expect(
      screen.getByRole('img', {
        name: 'Also here: Person 3, Person 4, Person 5, Person 6, Person 7, and Person 8',
      }),
    ).toHaveTextContent('+6');
    expect(screen.queryByRole('img', { name: 'Person 3' })).not.toBeInTheDocument();
    expect(screen.getAllByRole('img', { name: 'Person 0' })).toHaveLength(1);
    expect(screen.getByRole('img', { name: 'Person 2' })).toBeInTheDocument();

    offsetWidth.mockRestore();
  });

  it('first shows somebody at the start wholly on a measured bar, rather than gliding in', () => {
    const offsetWidth = vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(300);

    render(
      timeline([{ id: 'dan', atSeconds: 0, name: 'Dan', label: 'Dan, at 0:00', face: face('D') }]),
    );

    expect(screen.getByRole('img', { name: 'Dan, at 0:00' }).closest('span[style]')).toHaveStyle({
      left: '14px',
    });

    offsetWidth.mockRestore();
  });

  it('shows the time along and the time in all', () => {
    render(timeline());

    expect(screen.getByText('20:00')).toBeInTheDocument();
    expect(screen.getByText('40:00')).toBeInTheDocument();
  });

  it('shows a status between the two times', () => {
    render(
      <SharedTimeline
        label="Each member’s position in the party"
        durationSeconds={2400}
        filledSeconds={1200}
        people={[]}
        elapsed="20:00"
        total="40:00"
        status={<span>In sync</span>}
      />,
    );

    expect(screen.getByText('In sync')).toBeInTheDocument();
  });

  it('fans out the group under the pointer, and gathers it again after', () => {
    render(timeline(TOGETHER));

    const strip = screen.getByRole('group', {
      name: 'Each member’s position in the party',
    }).firstElementChild;

    expect(strip).toHaveAttribute('data-fanned', '');

    fireEvent.pointerMove(strip ?? document.body, { clientX: 0, clientY: -20 });

    expect(strip).toHaveAttribute('data-fanned', 'dan');

    fireEvent.pointerLeave(strip ?? document.body);

    expect(strip).toHaveAttribute('data-fanned', '');
  });

  it('does not fan anything for a pointer beside the faces rather than over them', () => {
    render(timeline(TOGETHER));

    const strip = screen.getByRole('group', {
      name: 'Each member’s position in the party',
    }).firstElementChild;

    fireEvent.pointerMove(strip ?? document.body, { clientX: 0, clientY: -200 });

    expect(strip).toHaveAttribute('data-fanned', '');
  });

  it('springs a group open and shut, then glides with the reports again once it settles', () => {
    render(timeline(TOGETHER));

    const strip = screen.getByRole('group', {
      name: 'Each member’s position in the party',
    }).firstElementChild;
    const dan = screen.getByRole('img', { name: 'Dan, at 10:00' }).closest('span[style]');

    fireEvent.pointerMove(strip ?? document.body, { clientX: 0, clientY: -20 });

    expect(dan?.getAttribute('style')).toContain('left var(--bounce-dur)');

    fireEvent.transitionEnd(dan ?? document.body, { propertyName: 'opacity' });

    expect(dan?.getAttribute('style')).toContain('left var(--bounce-dur)');

    fireEvent.transitionEnd(dan ?? document.body, { propertyName: 'left' });

    expect(dan?.getAttribute('style')).toContain('left 1s linear');
  });

  it('does not fan anything for a pointer below the bar', () => {
    render(timeline(TOGETHER));

    const strip = screen.getByRole('group', {
      name: 'Each member’s position in the party',
    }).firstElementChild;

    fireEvent.pointerMove(strip ?? document.body, { clientX: 0, clientY: 40 });

    expect(strip).toHaveAttribute('data-fanned', '');
  });

  it('reads a folded count out in the words it is given', () => {
    const offsetWidth = vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(300);

    render(
      <SharedTimeline
        label="Party"
        durationSeconds={2400}
        filledSeconds={600}
        elapsed="10:00"
        total="40:00"
        alsoHereLabel={(names) => `${names.length.toString()} more`}
        people={Array.from({ length: 8 }, (_, index) => ({
          id: `p${index.toString()}`,
          atSeconds: 600,
          name: `P${index.toString()}`,
          label: `P${index.toString()}`,
          face: face('P'),
        }))}
      />,
    );

    expect(screen.getByRole('img', { name: '5 more' })).toBeInTheDocument();

    offsetWidth.mockRestore();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(SharedTimeline.displayName).toBe('SharedTimeline');
  });
});
