import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Dither } from './Dither';

describe('Dither', () => {
  it('lies over the page, hidden from readers', () => {
    const { container } = render(<Dither className="grain" />);
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
  });
});
