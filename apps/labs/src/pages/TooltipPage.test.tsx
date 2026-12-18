import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TooltipPage } from './TooltipPage';

describe('TooltipPage', () => {
  it('draws its sections', () => {
    render(<TooltipPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
