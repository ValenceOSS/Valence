import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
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
  it('jumps to each edge, in big steps with shift, and ignores other keys', () => {
    const onChange = vi.fn<(next: Hsv) => void>();
    render(<ColourArea hsv={{ h: 200, s: 0.5, v: 0.5 }} onChange={onChange} label="Shade" />);
    const knob = screen.getByRole('slider', { name: 'Shade' });
    for (const key of ['ArrowLeft', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'])
      fireEvent.keyDown(knob, { key, shiftKey: true });
    fireEvent.keyDown(knob, { key: 'Tab' });
    expect(onChange.mock.calls.map(([next]) => [next.s, next.v])).toEqual([
      [0.4, 0.5],
      [0.5, 0.6],
      [0.5, 0.4],
      [0, 0.5],
      [1, 0.5],
      [0.5, 1],
      [0.5, 0],
    ]);
  });

  it('follows the pointer across the square while it is held', () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <ColourArea hsv={{ h: 200, s: 0.5, v: 0.5 }} onChange={onChange} label="Shade" />,
    );
    const square = screen.getByRole('slider', { name: 'Shade' }).parentElement!;
    vi.spyOn(square, 'getBoundingClientRect').mockReturnValue(
      DOMRect.fromRect({ x: 0, y: 0, width: 200, height: 100 }),
    );
    vi.spyOn(square, 'hasPointerCapture').mockReturnValueOnce(false).mockReturnValue(true);
    fireEvent.pointerDown(square, { pointerId: 1, clientX: 50, clientY: 25 });
    expect(onChange).toHaveBeenLastCalledWith({ h: 200, s: 0.25, v: 0.75 });
    fireEvent.pointerMove(square, { pointerId: 1, clientX: 300, clientY: 200 });
    fireEvent.pointerMove(square, { pointerId: 1, clientX: 300, clientY: 200 });
    expect(onChange).toHaveBeenLastCalledWith({ h: 200, s: 1, v: 0 });
    onChange.mockClear();
    rerender(
      <ColourArea hsv={{ h: 200, s: 0.5, v: 0.5 }} onChange={onChange} label="Shade" disabled />,
    );
    fireEvent.pointerDown(square, { pointerId: 2, clientX: 50, clientY: 25 });
    expect(onChange).not.toHaveBeenCalled();
  });
});
