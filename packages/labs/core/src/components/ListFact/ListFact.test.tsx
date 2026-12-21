import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ListFact } from './ListFact';

describe('ListFact', () => {
  it('says what a fact is and its value', () => {
    render(<ListFact label="Codec">HEVC</ListFact>);
    expect(screen.getByText('Codec')).toBeInTheDocument();
    expect(screen.getByText('HEVC')).toBeInTheDocument();
  });

  it('shows a swatch of its colour', () => {
    const { container } = render(
      <ListFact label="Accent" swatch="#ff0000">
        Red
      </ListFact>,
    );
    expect(
      container
        .querySelector<HTMLElement>('[aria-hidden="true"]')
        ?.style.getPropertyValue('--swatch'),
    ).toBe('#ff0000');
  });
});
