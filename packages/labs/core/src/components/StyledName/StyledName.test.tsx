import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { StyledName } from './StyledName';

describe('StyledName', () => {
  it('writes the name in the colour chosen', () => {
    render(<StyledName colour="#ff0000">Marques</StyledName>);

    expect(screen.getByText('Marques')).toHaveStyle({ color: '#ff0000' });
  });

  it('is plain when nothing was chosen', () => {
    render(<StyledName>Marques</StyledName>);

    expect(screen.getByText('Marques').getAttribute('style') ?? '').toBe('');
  });
});
