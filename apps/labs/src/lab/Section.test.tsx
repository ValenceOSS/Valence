import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Section } from './Section';

describe('Section', () => {
  it('heads its examples and notes them', () => {
    render(
      <Section title="Sizes" note="Five of them">
        Examples
      </Section>,
    );
    expect(screen.getByRole('heading', { level: 2, name: 'Sizes' })).toBeInTheDocument();
    expect(screen.getByText('Five of them')).toBeInTheDocument();
  });
});
