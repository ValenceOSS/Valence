import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ScreenHomePage } from './ScreenHomePage';

describe('ScreenHomePage', () => {
  it('draws the featured carousel and the rails beneath it', () => {
    render(<ScreenHomePage />);
    expect(screen.getByRole('region', { name: 'Featured' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Continue watching' })).toBeInTheDocument();
  });
});
