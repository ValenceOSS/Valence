import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Kbd } from './Kbd';

describe('Kbd', () => {
  it('draws each key of a shortcut as a cap', () => {
    const { container } = render(<Kbd keys={['⇧', 'K']} />);
    expect([...container.querySelectorAll('.v-kbd-key')].map((k) => k.textContent)).toEqual([
      '⇧',
      'K',
    ]);
  });

  it('says keys in words for readers', () => {
    render(<Kbd keys="esc" names={{ esc: 'Escape' }} />);
    expect(screen.getByText('Escape')).toHaveClass('sr-only');
  });
});
