import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { TimelineShowCell } from './TimelineShowCell';

const ROW = {
  id: 'severance',
  title: 'Severance',
  detail: 'S02E03 – S02E06',
  state: { label: 'Wanted', tone: 'info' as const },
  releases: [],
};

describe('TimelineShowCell', () => {
  it('reads out the show, what is coming and where it stands, and opens when pressed', async () => {
    const onPress = vi.fn();
    render(<TimelineShowCell row={ROW} onPress={onPress} />);
    await userEvent.click(
      screen.getByRole('button', { name: 'Severance, S02E03 – S02E06, Wanted' }),
    );
    expect(onPress).toHaveBeenCalledOnce();
  });

  it('shows where it stands as a badge', () => {
    render(<TimelineShowCell row={ROW} onPress={() => {}} />);
    expect(screen.getByText('Wanted')).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(TimelineShowCell.displayName).toBe('TimelineShowCell');
  });
});
