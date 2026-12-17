import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LinkPage } from './LinkPage';

describe('LinkPage', () => {
  it('draws its sections', () => {
    render(<LinkPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
