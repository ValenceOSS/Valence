import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DropdownPage } from './DropdownPage';

describe('DropdownPage', () => {
  it('draws its sections', () => {
    render(<DropdownPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
