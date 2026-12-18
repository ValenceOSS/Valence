import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ContextMenuPage } from './ContextMenuPage';

describe('ContextMenuPage', () => {
  it('draws its sections', () => {
    render(<ContextMenuPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
