import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ToastPage } from './ToastPage';

describe('ToastPage', () => {
  it('draws its sections', () => {
    render(<ToastPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
