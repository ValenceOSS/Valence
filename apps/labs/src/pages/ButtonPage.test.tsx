import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ButtonPage } from './ButtonPage';

describe('ButtonPage', () => {
  it('draws its sections', () => {
    render(<ButtonPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
