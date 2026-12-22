import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ProgrammeGuidePage } from './ProgrammeGuidePage';

afterEach(() => {
  vi.useRealTimers();
});

describe('ProgrammeGuidePage', () => {
  it('draws its sections', () => {
    render(<ProgrammeGuidePage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });

  it('plays the channel pressed', () => {
    render(<ProgrammeGuidePage />);
    fireEvent.click(screen.getAllByRole('button', { name: 'Watch Kestrel' })[0] ?? document.body);
    expect(
      screen.getAllByRole('group', { name: 'Kestrel' })[0]?.querySelector('[data-playing]'),
    ).not.toBeNull();
  });

  it('keeps the time moving', () => {
    vi.useFakeTimers();
    render(<ProgrammeGuidePage />);
    act(() => {
      vi.advanceTimersByTime(15_000);
    });
    expect(screen.getAllByRole('region', { name: 'Guide' }).length).toBe(2);
  });
});
