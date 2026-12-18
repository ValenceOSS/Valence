import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TickRailPage } from './TickRailPage';

describe('TickRailPage', () => {
  it('draws its sections', () => {
    render(<TickRailPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
