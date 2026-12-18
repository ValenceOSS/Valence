import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SliderPage } from './SliderPage';

describe('SliderPage', () => {
  it('draws its sections', () => {
    render(<SliderPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
