import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SpanPicker } from './SpanPicker';

const values = Array.from({ length: 21 }, (_, i) => i % 5);

describe('SpanPicker', () => {
  it('moves the chosen span with the arrow keys and to either end', async () => {
    const onSpanChange = vi.fn();
    render(
      <SpanPicker
        label="Days shown"
        values={values}
        ceiling={5}
        span={{ start: 5, end: 15 }}
        onSpanChange={onSpanChange}
        tickOf={(i) => `Day ${i}`}
      />,
    );
    const window = screen.getByRole('slider', { name: 'Days shown' });
    expect(window).toHaveAttribute('aria-valuetext', 'Day 5 to Day 15');
    window.focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(onSpanChange).toHaveBeenLastCalledWith({ start: 6, end: 16 });
    await userEvent.keyboard('{Home}');
    expect(onSpanChange).toHaveBeenLastCalledWith({ start: 0, end: 10 });
  });
});
