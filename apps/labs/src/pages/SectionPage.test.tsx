import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SectionPage } from './SectionPage';

describe('SectionPage', () => {
  it('draws its sections', () => {
    render(<SectionPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
