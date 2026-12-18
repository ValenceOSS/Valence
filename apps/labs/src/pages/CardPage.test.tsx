import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CardPage } from './CardPage';

describe('CardPage', () => {
  it('draws its sections', () => {
    render(<CardPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
