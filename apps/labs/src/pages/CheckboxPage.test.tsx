import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CheckboxPage } from './CheckboxPage';

describe('CheckboxPage', () => {
  it('draws its sections', () => {
    render(<CheckboxPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
