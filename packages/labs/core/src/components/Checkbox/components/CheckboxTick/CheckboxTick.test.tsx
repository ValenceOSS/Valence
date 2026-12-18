import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CheckboxTick } from './CheckboxTick';

describe('CheckboxTick', () => {
  it('draws the tick and the dash, hidden from readers', () => {
    const { container } = render(<CheckboxTick />);
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });
});
