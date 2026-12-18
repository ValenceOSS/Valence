import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ResizablePage } from './ResizablePage';

describe('ResizablePage', () => {
  it('draws its sections', () => {
    render(<ResizablePage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
