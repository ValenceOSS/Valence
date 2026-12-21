import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AvatarTimelinePage } from './AvatarTimelinePage';

afterEach(() => {
  vi.useRealTimers();
});

describe('AvatarTimelinePage', () => {
  it('draws its sections', () => {
    render(<AvatarTimelinePage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });

  it('moves the party along as it plays', () => {
    vi.useFakeTimers();
    render(<AvatarTimelinePage />);
    expect(screen.getAllByText('40:12').length).toBeGreaterThan(0);
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(screen.getAllByText('40:13').length).toBeGreaterThan(0);
  });

  it('writes a time past the hour with hours', () => {
    render(<AvatarTimelinePage />);
    expect(screen.getAllByText('1:56:00').length).toBeGreaterThan(0);
  });
});
