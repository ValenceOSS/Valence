import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CalendarFilters } from './CalendarFilters';

const EVERYTHING = { kinds: 'all', from: 'all', who: 'mine' } as const;

describe('CalendarFilters', () => {
  it('narrows the calendar to films', async () => {
    const onChoose = vi.fn();
    render(<CalendarFilters choice={EVERYTHING} maySeeEveryone={false} onChoose={onChoose} />);
    await userEvent.click(screen.getByRole('button', { name: 'Filter calendar' }));
    await userEvent.click(await screen.findByRole('menuitemradio', { name: 'Films' }));
    expect(onChoose).toHaveBeenCalledWith({ ...EVERYTHING, kinds: 'films' });
  });

  it('offers everyone’s requests only to somebody who may see them', async () => {
    const onChoose = vi.fn();
    const { rerender } = render(
      <CalendarFilters choice={EVERYTHING} maySeeEveryone={false} onChoose={onChoose} />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Filter calendar' }));
    expect(screen.queryByRole('menuitemradio', { name: 'Everyone' })).toBeNull();
    rerender(<CalendarFilters choice={EVERYTHING} maySeeEveryone onChoose={onChoose} />);
    await userEvent.click(await screen.findByRole('menuitemradio', { name: 'Everyone' }));
    expect(onChoose).toHaveBeenCalledWith({ ...EVERYTHING, who: 'everyone' });
  });

  it('shows pressed while anything is narrowed', () => {
    render(
      <CalendarFilters
        choice={{ ...EVERYTHING, from: 'requests' }}
        maySeeEveryone={false}
        onChoose={() => {}}
      />,
    );
    expect(screen.getByRole('button', { name: 'Filter calendar' })).toHaveAttribute('data-pressed');
  });

  it('sets a display name so devtools can identify it', () => {
    expect(CalendarFilters.displayName).toBe('CalendarFilters');
  });
});
