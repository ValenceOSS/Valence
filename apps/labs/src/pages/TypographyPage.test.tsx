import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TypographyPage } from './TypographyPage';

describe('TypographyPage', () => {
  it('draws its sections', () => {
    render(<TypographyPage />);
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0);
  });
});
