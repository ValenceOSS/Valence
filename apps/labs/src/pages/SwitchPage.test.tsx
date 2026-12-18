import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SwitchPage } from './SwitchPage';

describe('SwitchPage', () => {
  it('draws its sections', () => {
    render(<SwitchPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
