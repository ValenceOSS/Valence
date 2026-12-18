import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CheckboxMark } from './CheckboxMark';

describe('CheckboxMark', () => {
  it('draws a ticked box as a picture, hidden from readers', () => {
    const { container } = render(<CheckboxMark checked />);
    const mark = container.firstElementChild;
    expect(mark).toHaveAttribute('aria-hidden', 'true');
    expect(mark?.querySelector('.v-check-box')).toHaveAttribute('data-checked');
  });

  it('draws an empty box', () => {
    const { container } = render(<CheckboxMark checked={false} />);
    expect(container.querySelector('.v-check-box')).not.toHaveAttribute('data-checked');
  });
});
