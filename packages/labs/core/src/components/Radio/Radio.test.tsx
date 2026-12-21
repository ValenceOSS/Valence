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
  it('draws its choice as a row, a tile or a swatch', () => {
    const { rerender } = render(
      <RadioGroup label="Quality" look="rows">
        <Radio
          value="4k"
          label="4K"
          description="Sharpest"
          aside="Uses most data"
          picture={<span>P</span>}
        />
        <Radio value="hd" label="HD" />
      </RadioGroup>,
    );
    expect(screen.getByRole('radio', { name: /4K/u })).toHaveAccessibleDescription('Sharpest');
    rerender(
      <RadioGroup label="Quality" look="tiles">
        <Radio value="4k" label="4K" aside="Uses most data" />
      </RadioGroup>,
    );
    expect(screen.getByText('Uses most data')).toBeInTheDocument();
    rerender(
      <RadioGroup label="Colour" look="swatches">
        <Radio value="#ff0000" label="Red" />
        <Radio value="blue" label="Blue" colour="#0000ff" />
      </RadioGroup>,
    );
    expect(screen.getByRole('radio', { name: 'Blue' })).toHaveStyle({ backgroundColor: '#0000ff' });
  });
});
