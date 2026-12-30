import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { reduceMotion } from '@ValenceLabs/core/testing/reduceMotion';
import { Slider } from './Slider';

const trackAt = (left: number, width: number) =>
  vi
    .spyOn(Element.prototype, 'getBoundingClientRect')
    .mockReturnValue(DOMRect.fromRect({ x: left, y: 0, width, height: 12 }));

const controlOf = (name: string) =>
  screen.getByRole('slider', { name }).closest('[data-segmented], [data-tone]')!.firstElementChild!;

describe('Slider', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('moves with the arrow keys', async () => {
    const onValueChange = vi.fn();
    render(
      <Slider aria-label="Volume" max={100} defaultValue={50} onValueChange={onValueChange} />,
    );
    screen.getByRole('slider', { name: 'Volume' }).focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(onValueChange).toHaveBeenLastCalledWith(51);
  });

  it('gives each end of a range its own name', () => {
    render(
      <Slider
        range
        aria-label="Years"
        max={2026}
        min={1900}
        defaultValue={[1990, 2000]}
        handleLabels={['From', 'To']}
      />,
    );
    expect(screen.getByRole('slider', { name: 'From' })).toHaveAttribute('aria-valuenow', '1990');
    expect(screen.getByRole('slider', { name: 'To' })).toHaveAttribute('aria-valuenow', '2000');
  });
  it('previews the value under the pointer and lets go when it leaves', () => {
    trackAt(0, 200);
    render(
      <Slider
        aria-label="Seek"
        max={100}
        defaultValue={10}
        notches={[30, 30, 60, 0, 100]}
        stretches={[{ from: 20, to: 70 }]}
        renderPreview={(v) => <span>at {v}</span>}
      />,
    );
    const control = controlOf('Seek');
    fireEvent.pointerEnter(control, { clientX: 100 });
    expect(screen.getByText('at 50')).toBeInTheDocument();
    fireEvent.pointerMove(control, { clientX: 500 });
    expect(screen.getByText('at 100')).toBeInTheDocument();
    fireEvent.pointerLeave(control);
    expect(screen.queryByText(/^at /u)).not.toBeInTheDocument();
  });

  it('marks itself as previewing while the pointer shows a time, so the handle stops saying its own', () => {
    trackAt(0, 200);
    const { container } = render(
      <Slider aria-label="Seek" max={100} renderPreview={(v) => <span>at {v}</span>} />,
    );
    const root = container.firstElementChild;
    const control = controlOf('Seek');
    expect(root).not.toHaveAttribute('data-previewing');
    fireEvent.pointerEnter(control, { clientX: 100 });
    expect(root).toHaveAttribute('data-previewing');
    fireEvent.pointerLeave(control);
    expect(root).not.toHaveAttribute('data-previewing');
  });

  it('reads the pointer from the other end in a right-to-left page, and calmly when asked', () => {
    reduceMotion();
    trackAt(0, 200);
    render(<Slider aria-label="Seek" max={100} renderPreview={(v) => <span>at {v}</span>} />);
    const handle = screen.getByRole('slider', { name: 'Seek' });
    handle.closest<HTMLElement>('[data-index]')!.parentElement!.style.direction = 'rtl';
    fireEvent.pointerMove(controlOf('Seek'), { clientX: 50 });
    expect(screen.getByText('at 75')).toBeInTheDocument();
  });

  it('ignores the pointer while off or before it has a width', () => {
    trackAt(0, 0);
    const { rerender } = render(
      <Slider aria-label="Seek" max={100} renderPreview={(v) => <span>at {v}</span>} />,
    );
    fireEvent.pointerMove(controlOf('Seek'), { clientX: 50 });
    expect(screen.queryByText(/^at /u)).not.toBeInTheDocument();
    rerender(
      <Slider aria-label="Seek" max={100} disabled renderPreview={(v) => <span>at {v}</span>} />,
    );
    fireEvent.pointerMove(controlOf('Seek'), { clientX: 50 });
    expect(screen.queryByText(/^at /u)).not.toBeInTheDocument();
  });

  it('stretches its handle when moved quickly and settles once let go', () => {
    vi.useFakeTimers();
    const onValueCommit = vi.fn();
    render(
      <Slider
        aria-label="Volume"
        max={10}
        defaultValue={5}
        slim
        revealHandle
        tone="overlay"
        stretches={[{ from: 2, to: 4 }]}
        valueLabel={(v) => `${v} of 10`}
        onValueCommit={onValueCommit}
      />,
    );
    const handle = screen.getByRole('slider', { name: 'Volume' });
    expect(handle).toHaveAttribute('aria-valuetext', '5 of 10');
    fireEvent.keyDown(handle, { key: 'ArrowRight' });
    fireEvent.keyDown(handle, { key: 'ArrowRight' });
    fireEvent.keyDown(handle, { key: 'ArrowLeft' });
    expect(screen.getByText('6 of 10')).toBeInTheDocument();
    expect(onValueCommit).toHaveBeenLastCalledWith(6);
    vi.advanceTimersByTime(200);
    vi.useRealTimers();
  });

  it('follows the value it is given and reports both ends of a range', () => {
    const onValueChange = vi.fn();
    const onValueCommit = vi.fn();
    const { rerender } = render(
      <Slider
        range
        aria-label="Years"
        min={0}
        max={10}
        value={[2, 8]}
        handleLabels={['From', 'To']}
        onValueChange={onValueChange}
        onValueCommit={onValueCommit}
      />,
    );
    fireEvent.keyDown(screen.getByRole('slider', { name: 'To' }), { key: 'ArrowRight' });
    expect(onValueChange).toHaveBeenLastCalledWith([2, 9]);
    expect(onValueCommit).toHaveBeenLastCalledWith([2, 9]);
    rerender(<Slider aria-label="Volume" max={10} value={3} />);
    expect(screen.getByRole('slider', { name: 'Volume' })).toHaveAttribute('aria-valuenow', '3');
    rerender(
      <Slider key="range" range aria-label="Years" max={10} handleLabels={['From', 'To']} />,
    );
    expect(screen.getByRole('slider', { name: 'To' })).toHaveAttribute('aria-valuenow', '10');
  });

  it('keeps its full-size knob inside its own width, so it never hangs past its column', () => {
    const { container } = render(<Slider aria-label="Zoom" max={100} defaultValue={0} />);

    expect(container.querySelector('.v-slider-control')).toHaveClass(
      'group-not-data-slim/slider:mx-[calc(var(--kw)/2)]',
    );
  });
});
