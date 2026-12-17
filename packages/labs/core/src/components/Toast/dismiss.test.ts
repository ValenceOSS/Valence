import { describe, expect, it, vi } from 'vitest';
import { dismiss } from './dismiss';
import { toastManager } from './toastManager';

describe('dismiss', () => {
  it('takes one toast away', () => {
    const close = vi.spyOn(toastManager('dismiss-test'), 'close');
    dismiss('t1', 'dismiss-test');
    expect(close).toHaveBeenCalledWith('t1');
  });

  it('takes every toast away without an id', () => {
    const close = vi.spyOn(toastManager(), 'close');
    dismiss();
    expect(close).toHaveBeenCalledWith(undefined);
  });
});
