import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { answerShowcaseFetches } from './answerShowcaseFetches';

const original = window.fetch;

const passedOn = vi.fn(() => Promise.resolve(new Response('elsewhere')));

/**
 * Says whether a request was answered in the time anything answered at once would be.
 *
 * @param path - What to ask for.
 * @returns Whether an answer came.
 */
const isAnswered = (path: string): Promise<boolean> =>
  Promise.race([
    window.fetch(path).then(() => true),
    new Promise<boolean>((resolve) => {
      setTimeout(() => {
        resolve(false);
      }, 20);
    }),
  ]);

describe('answerShowcaseFetches', () => {
  beforeEach(() => {
    window.fetch = passedOn;
    answerShowcaseFetches();
  });

  afterEach(() => {
    window.fetch = original;
    passedOn.mockClear();
  });

  it('answers for the server the landing does not have', async () => {
    const answer = await window.fetch('/api/libraries');

    expect(answer.ok).toBe(true);
    expect(passedOn).not.toHaveBeenCalled();
  });

  it('leaves a preview or a channel being tuned to waiting, so their stills show', async () => {
    expect(await isAnswered('/api/media/one/preview')).toBe(false);
    expect(await isAnswered('/api/live/channels/one/watch')).toBe(false);
  });

  it('passes on whatever is not for the server', async () => {
    await window.fetch('/elsewhere');

    expect(passedOn).toHaveBeenCalledTimes(1);
  });
});
