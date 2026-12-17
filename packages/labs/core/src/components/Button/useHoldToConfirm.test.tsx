import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useHoldToConfirm } from './useHoldToConfirm';

const Holder = ({ onConfirm, duration }: { onConfirm?: () => void; duration?: number }) => {
  const { holding, confirmed, handlers } = useHoldToConfirm(
    onConfirm === undefined ? undefined : { onConfirm, duration },
  );
  return (
    <div
      role="button"
      tabIndex={0}
      data-holding={holding || undefined}
      data-confirmed={confirmed || undefined}
      {...handlers}
    >
      Delete
    </div>
  );
};
Holder.displayName = 'Holder';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('useHoldToConfirm', () => {
  it('confirms after the whole hold', () => {
    const onConfirm = vi.fn();
    render(<Holder onConfirm={onConfirm} duration={500} />);
    const target = screen.getByRole('button');
    fireEvent.pointerDown(target, { button: 0, pointerId: 1 });
    expect(target).toHaveAttribute('data-holding');
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(onConfirm).toHaveBeenCalledOnce();
    expect(target).toHaveAttribute('data-confirmed');
    act(() => {
      vi.advanceTimersByTime(1400);
    });
    expect(target).not.toHaveAttribute('data-confirmed');
  });

  it('cancels when let go too soon', () => {
    const onConfirm = vi.fn();
    render(<Holder onConfirm={onConfirm} />);
    const target = screen.getByRole('button');
    fireEvent.keyDown(target, { key: ' ' });
    act(() => {
      vi.advanceTimersByTime(600);
    });
    fireEvent.keyUp(target, { key: ' ' });
    act(() => {
      vi.advanceTimersByTime(1200);
    });
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('ignores other keys and buttons', () => {
    const onConfirm = vi.fn();
    render(<Holder onConfirm={onConfirm} />);
    const target = screen.getByRole('button');
    fireEvent.keyDown(target, { key: 'a' });
    fireEvent.keyUp(target, { key: 'a' });
    fireEvent.pointerDown(target, { button: 2 });
    fireEvent.contextMenu(target);
    act(() => {
      vi.advanceTimersByTime(1200);
    });
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('does nothing without a hold', () => {
    render(<Holder />);
    expect(screen.getByRole('button')).not.toHaveAttribute('data-holding');
  });
});
