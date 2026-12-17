import { describe, expect, it, vi } from 'vitest';
import { toastManager } from './toastManager';
import { warn } from './warn';

describe('warn', () => {
  it('puts up a toast in its tone', () => {
    const add = vi.spyOn(toastManager('warn-test'), 'add');
    warn('Library scanned', { where: 'warn-test' });
    expect(add).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Library scanned', type: 'warning' }),
    );
  });
});
