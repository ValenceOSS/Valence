import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DrawerPage } from './DrawerPage';

describe('DrawerPage', () => {
  it('draws its sections', () => {
    render(<DrawerPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
