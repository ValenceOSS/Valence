import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { StepperPage } from './StepperPage';

describe('StepperPage', () => {
  it('draws its sections', () => {
    render(<StepperPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
