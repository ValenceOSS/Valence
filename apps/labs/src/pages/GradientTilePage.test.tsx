import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { GradientTilePage } from './GradientTilePage';

describe('GradientTilePage', () => {
  it('offers both ends of the theme', () => {
    render(<GradientTilePage />);

    expect(screen.getAllByRole('textbox', { name: 'Top colour' })[0]).toHaveValue('#3a0f14');
    expect(screen.getAllByRole('textbox', { name: 'Bottom colour' })[0]).toHaveValue('#e86a85');
  });
});
