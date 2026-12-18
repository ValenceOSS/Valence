import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ButtonSpinner } from './ButtonSpinner';

describe('ButtonSpinner', () => {
  it('stays out of the way of pointers and screen readers', () => {
    const { container } = render(<ButtonSpinner label="Saving" />);
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
    expect(container.firstElementChild).toHaveAttribute('data-slot', 'busy');
  });
});
