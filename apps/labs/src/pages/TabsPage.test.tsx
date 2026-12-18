import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TabsPage } from './TabsPage';

describe('TabsPage', () => {
  it('draws its sections', () => {
    render(<TabsPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
