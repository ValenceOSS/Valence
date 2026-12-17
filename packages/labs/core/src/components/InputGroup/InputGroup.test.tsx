import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Input } from '@ValenceLabs/core/components/Input/Input';
import { InputGroupText } from '@ValenceLabs/core/components/InputGroupText/InputGroupText';
import { InputGroup } from './InputGroup';

describe('InputGroup', () => {
  it('joins its parts and sizes them alike', () => {
    render(
      <InputGroup size="lg">
        <InputGroupText>https://</InputGroupText>
        <Input aria-label="Address" />
      </InputGroup>,
    );
    expect(screen.getByText('https://')).toHaveAttribute('data-size', 'lg');
    expect(screen.getByRole('textbox', { name: 'Address' })).toBeInTheDocument();
  });
});
