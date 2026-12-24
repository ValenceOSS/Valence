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

  it('lets a tile picture span the tile, so a preview shows at full width', () => {
    const { container } = render(
      <RadioGroup label="Theme" look="tiles" value="dark">
        <Radio value="dark" label="Dark" picture={<span className="block w-full" />} />
      </RadioGroup>,
    );
    expect(container.querySelector('.v-radio-picture')).toHaveClass('self-stretch');
  });

  it('fills a swatch with a picture in place of a colour, keeping its name', () => {
    const { container } = render(
      <RadioGroup label="Filter" look="swatches" value="grey">
        <Radio value="grey" label="Greyscale" picture={<img alt="" src="/face.png" />} />
      </RadioGroup>,
    );
    expect(screen.getByRole('radio', { name: 'Greyscale' })).toBeChecked();
    expect(container.querySelector('.v-radio-swatch-picture img')).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Greyscale' })).not.toHaveStyle({
      backgroundColor: 'grey',
    });
  });

  it('draws a card as a picture over its name, the name read out once', () => {
    render(
      <RadioGroup label="Filter" look="cards" value="noir">
        <Radio value="noir" label="Noir" picture={<img alt="" src="/face.png" />} />
        <Radio value="warm" label="Warm" picture={<img alt="" src="/face.png" />} />
      </RadioGroup>,
    );
    expect(screen.getByRole('radio', { name: 'Noir' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Warm' })).not.toBeChecked();
    expect(screen.getByText('Warm')).toHaveAttribute('aria-hidden', 'true');
  });
  it('draws a picture with no frame, marking only the chosen one with a check', () => {
    const { container } = render(
      <RadioGroup label="Border" look="pictures" value="ring">
        <Radio value="none" label="None" picture={<img alt="" src="/face.png" />} />
        <Radio value="ring" label="Ring" picture={<img alt="" src="/face.png" />} />
      </RadioGroup>,
    );
    expect(screen.getByRole('radio', { name: 'Ring' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'None' })).not.toBeChecked();
    expect(container.querySelectorAll('.v-radio-picture')).toHaveLength(2);
    expect(container.querySelector('.v-radio-picture-check[data-checked]')).not.toBeNull();
  });
});
