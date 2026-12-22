import { describe, expect, it, vi } from 'vitest';
import { playersReplaced } from '@ValenceClient/players/playersReplaced';

describe('playersReplaced', () => {
  it('tells everyone listening, until each stops', () => {
    const one = vi.fn();
    const other = vi.fn();
    const stopOne = playersReplaced.subscribe(one);
    const stopOther = playersReplaced.subscribe(other);

    playersReplaced.tell();
    stopOne();
    playersReplaced.tell();
    stopOther();
    playersReplaced.tell();

    expect(one).toHaveBeenCalledTimes(1);
    expect(other).toHaveBeenCalledTimes(2);
  });

  it('tells someone listening twice over only once', () => {
    const listener = vi.fn();
    const stop = playersReplaced.subscribe(listener);
    const stopAgain = playersReplaced.subscribe(listener);

    playersReplaced.tell();
    stop();
    stopAgain();

    expect(listener).toHaveBeenCalledTimes(1);
  });
});
