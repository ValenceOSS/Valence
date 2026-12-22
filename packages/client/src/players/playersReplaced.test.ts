import { describe, expect, it, vi } from 'vitest';
import { playersReplaced } from '@ValenceClient/players/playersReplaced';

describe('playersReplaced', () => {
  it('tells everyone listening, until each stops', async () => {
    const one = vi.fn();
    const other = vi.fn();
    const stopOne = playersReplaced.subscribe(one);
    const stopOther = playersReplaced.subscribe(other);

    playersReplaced.tell();
    await Promise.resolve();
    stopOne();
    playersReplaced.tell();
    await Promise.resolve();
    stopOther();
    playersReplaced.tell();
    await Promise.resolve();

    expect(one).toHaveBeenCalledTimes(1);
    expect(other).toHaveBeenCalledTimes(2);
  });

  it('tells someone listening twice over only once', async () => {
    const listener = vi.fn();
    const stop = playersReplaced.subscribe(listener);
    const stopAgain = playersReplaced.subscribe(listener);

    playersReplaced.tell();
    await Promise.resolve();
    stop();
    stopAgain();

    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('tells nobody until the players being let go together have all gone, and then only once', async () => {
    const listener = vi.fn();
    const stop = playersReplaced.subscribe(listener);

    playersReplaced.tell();
    playersReplaced.tell();

    expect(listener).not.toHaveBeenCalled();

    await Promise.resolve();
    stop();

    expect(listener).toHaveBeenCalledOnce();
  });
});
