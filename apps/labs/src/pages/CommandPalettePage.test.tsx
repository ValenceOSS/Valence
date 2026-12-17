import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CommandPalettePage } from './CommandPalettePage';

describe('CommandPalettePage', () => {
  it('draws its sections', () => {
    render(<CommandPalettePage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
