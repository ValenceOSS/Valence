import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { recoverTheLiveStream } from '@ValenceClient/live/recoverTheLiveStream';

const answers = vi.hoisted(() => ({ isUp: vi.fn<() => Promise<boolean>>() }));
const waiting = vi.hoisted(() => ({
  stop: vi.fn(),
  wait: vi.fn<(waiting: { onBack: () => void; onGaveUp: () => void }) => () => void>(),
}));

vi.mock('@ValenceClient/session/isTheServerUp', () => ({ isTheServerUp: answers.isUp }));
vi.mock('@ValenceClient/session/waitForTheServer', () => ({ waitForTheServer: waiting.wait }));

describe('recoverTheLiveStream', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(100_000);
    answers.isUp.mockReset();
    waiting.wait.mockReset();
    waiting.stop.mockReset();
    waiting.wait.mockReturnValue(waiting.stop);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('tunes in again at once when only the stream was lost', async () => {
    answers.isUp.mockResolvedValue(true);
    const onTuneAgain = vi.fn();

    recoverTheLiveStream({ recoveries: {}, onTuneAgain, onGaveUp: vi.fn() });
    await vi.runAllTimersAsync();

    expect(onTuneAgain).toHaveBeenCalledWith({ firstAtMs: 100_000 });
    expect(waiting.wait).not.toHaveBeenCalled();
  });

  it('gives up on a stream that has failed twice in quick succession already', async () => {
    answers.isUp.mockResolvedValue(true);
    const onTuneAgain = vi.fn();
    const onGaveUp = vi.fn();

    recoverTheLiveStream({
      recoveries: { firstAtMs: 98_000, secondAtMs: 99_000 },
      onTuneAgain,
      onGaveUp,
    });
    await vi.runAllTimersAsync();

    expect(onGaveUp).toHaveBeenCalled();
    expect(onTuneAgain).not.toHaveBeenCalled();
  });

  it('waits for a server that is down, and tunes in again once it is back', async () => {
    answers.isUp.mockResolvedValue(false);
    const onTuneAgain = vi.fn();

    recoverTheLiveStream({ recoveries: {}, onTuneAgain, onGaveUp: vi.fn() });
    await vi.runAllTimersAsync();

    expect(onTuneAgain).not.toHaveBeenCalled();

    waiting.wait.mock.calls[0]?.[0].onBack();

    expect(onTuneAgain).toHaveBeenCalledWith({});
  });

  it('does nothing more once it is stopped, and stops waiting for the server', async () => {
    answers.isUp.mockResolvedValue(false);
    const onTuneAgain = vi.fn();

    const stop = recoverTheLiveStream({ recoveries: {}, onTuneAgain, onGaveUp: vi.fn() });
    await vi.runAllTimersAsync();
    stop();

    expect(waiting.stop).toHaveBeenCalled();

    answers.isUp.mockResolvedValue(true);
    const stoppedFirst = recoverTheLiveStream({ recoveries: {}, onTuneAgain, onGaveUp: vi.fn() });
    stoppedFirst();
    await vi.runAllTimersAsync();

    expect(onTuneAgain).not.toHaveBeenCalled();
  });
});
