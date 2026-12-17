import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DataTablePage } from './DataTablePage';

describe('DataTablePage', () => {
  it('draws its sections', () => {
    render(<DataTablePage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
