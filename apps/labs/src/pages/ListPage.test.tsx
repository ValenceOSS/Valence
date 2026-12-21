import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ListPage } from './ListPage';

describe('ListPage', () => {
  it('draws its sections', () => {
    render(<ListPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });

  it('leads a row of people with their avatars', () => {
    render(<ListPage />);
    expect(screen.getByRole('img', { name: 'Kenji Mori' })).toBeInTheDocument();
  });
});
