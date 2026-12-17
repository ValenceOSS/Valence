import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SidebarPage } from './SidebarPage';

describe('SidebarPage', () => {
  it('draws its sections', () => {
    render(<SidebarPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
