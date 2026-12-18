import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { RadioGroup } from '@ValenceLabs/core/components/RadioGroup/RadioGroup';
import { Radio } from './Radio';

describe('Radio', () => {
  it('is one choice of its group, with words beneath it', () => {
    render(
      <RadioGroup label="Quality">
        <Radio value="4k" label="4K" description="Needs a fast connection" />
        <Radio value="hd" label="HD" disabled />
      </RadioGroup>,
    );
    expect(screen.getByRole('radio', { name: '4K' })).toBeInTheDocument();
    expect(screen.getByText('Needs a fast connection')).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'HD' })).toHaveAttribute('aria-disabled', 'true');
  });
});
