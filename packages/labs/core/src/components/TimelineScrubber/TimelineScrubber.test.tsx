import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TimelineScrubber } from './TimelineScrubber';

const MARKS = [
  { label: 'January 2025', year: '2025', at: 0 },
  { label: 'December 2024', year: '2024', at: 0.5 },
];

describe('TimelineScrubber', () => {
  it('says which month it stands at', () => {
    render(<TimelineScrubber marks={MARKS} progress={0.6} onScrub={() => undefined} />);
    expect(screen.getByRole('slider')).toHaveAttribute('aria-valuetext', 'December 2024');
    expect(screen.getByText('2024')).toBeInTheDocument();
  });

  it('moves with the keys and stops at the ends', () => {
    const onScrub = vi.fn();
    render(<TimelineScrubber marks={MARKS} progress={0.5} onScrub={onScrub} />);
    fireEvent.keyDown(screen.getByRole('slider'), { key: 'PageDown' });
    expect(onScrub.mock.calls.at(-1)?.[0]).toBeCloseTo(0.6);
    fireEvent.keyDown(screen.getByRole('slider'), { key: 'End' });
    expect(onScrub).toHaveBeenLastCalledWith(1);
  });
});
