import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CalendarPage } from './CalendarPage';

describe('CalendarPage', () => {
  it('draws its sections', () => {
    render(<CalendarPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
