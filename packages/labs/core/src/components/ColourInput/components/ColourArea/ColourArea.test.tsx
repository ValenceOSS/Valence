import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import type { Hsv } from '@ValenceLabs/core/components/ColourInput/ColourInput.types';
import { ColourArea } from './ColourArea';

describe('ColourArea', () => {
  it('moves through shades with the arrow keys', async () => {
    const seen: Hsv[] = [];
    const onChange = (next: Hsv) => seen.push(next);
    render(<ColourArea hsv={{ h: 200, s: 0.5, v: 0.5 }} onChange={onChange} label="Shade" />);
    screen.getByRole('slider', { name: 'Shade' }).focus();
    await userEvent.keyboard('{ArrowRight}');
    const [next] = seen;
    expect(next?.h).toBe(200);
    expect(next?.v).toBe(0.5);
    expect(next?.s).toBeGreaterThan(0.5);
  });
});
