import { EventEmitter } from 'node:events';
import { describe, expect, it, vi } from 'vitest';
import { forgetTheLastInstall } from './forgetTheLastInstall';

describe('forgetTheLastInstall', () => {
  it('drops what waits for a download, and keeps what listens for errors', () => {
    const updater = new EventEmitter();
    const quit = vi.fn();
    const failed = vi.fn();

    updater.on('update-downloaded', quit);
    updater.on('error', failed);
    forgetTheLastInstall(updater);
    updater.emit('update-downloaded');
    updater.emit('error', new Error('no room'));

    expect(quit).not.toHaveBeenCalled();
    expect(failed).toHaveBeenCalledOnce();
  });
});
