import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AlertDialogPage } from './AlertDialogPage';

describe('AlertDialogPage', () => {
  it('draws its sections', () => {
    render(<AlertDialogPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
