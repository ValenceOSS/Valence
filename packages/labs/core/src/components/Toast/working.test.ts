import { describe, expect, it, vi } from 'vitest';
import { toastManager } from './toastManager';
import { working } from './working';

describe('working', () => {
  it('puts up a toast in its tone', () => {
    const add = vi.spyOn(toastManager('working-test'), 'add');
    working('Library scanned', { where: 'working-test' });
    expect(add).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Library scanned', type: 'working' }),
    );
  });
});
