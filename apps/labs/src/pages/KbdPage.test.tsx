import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { KbdPage } from './KbdPage';

describe('KbdPage', () => {
  it('draws its sections', () => {
    render(<KbdPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
