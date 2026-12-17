import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SwitchMark } from './SwitchMark';

describe('SwitchMark', () => {
  it('draws a switch as a picture, hidden from readers', () => {
    const { container } = render(<SwitchMark checked />);
    const mark = container.firstElementChild;
    expect(mark).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelector('[data-checked]')).toBeInTheDocument();
  });

  it('draws a switch that is off', () => {
    const { container } = render(<SwitchMark checked={false} />);
    expect(container.querySelector('[data-checked]')).not.toBeInTheDocument();
  });
});
