import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { GradientTilePage } from './GradientTilePage';

describe('GradientTilePage', () => {
  it('offers both ends of the theme', () => {
    render(<GradientTilePage />);

    expect(screen.getAllByRole('button', { name: 'Top colour, #3a0f14' })).toHaveLength(2);
    expect(screen.getAllByRole('button', { name: 'Bottom colour, #e86a85' })).toHaveLength(2);
  });
});
