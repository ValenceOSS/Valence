import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BrandGlyphPage } from './BrandGlyphPage';

describe('BrandGlyphPage', () => {
  it('draws its sections', () => {
    render(<BrandGlyphPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
    expect(screen.getByRole('img', { name: 'apple' })).toBeInTheDocument();
  });
});
