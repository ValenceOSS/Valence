import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TogglePage } from './TogglePage';

describe('TogglePage', () => {
  it('draws its sections', () => {
    render(<TogglePage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
