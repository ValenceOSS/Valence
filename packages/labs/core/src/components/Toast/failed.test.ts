import { describe, expect, it, vi } from 'vitest';
import { toastManager } from './toastManager';
import { failed } from './failed';

describe('failed', () => {
  it('puts up a toast in its tone', () => {
    const add = vi.spyOn(toastManager('failed-test'), 'add');
    failed('Library scanned', { where: 'failed-test' });
    expect(add).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Library scanned', type: 'failed' }),
    );
  });
});
