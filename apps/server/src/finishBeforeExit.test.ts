import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FINISHES_WITHIN_MS, finishBeforeExit } from "@ValenceServer/finishBeforeExit";
import type { Leaving } from "@ValenceServer/finishBeforeExit";

/**
 * A process that can be sent a signal, and remembers how it left.
 *
 * @returns The process, a way to signal it, and the codes it left with.
 */
const aProcess = () => {
  const listeners = new Map<string, () => void>();
  const left: number[] = [];

  const leaving: Leaving = {
    once: (signal, listener) => {
      listeners.set(signal, listener);
    },
    exit: (code) => {
      left.push(code);
    },
  };

  return {
    leaving,
    left,
    send: (signal: string) => {
      listeners.get(signal)?.();
    },
  };
};

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("finishBeforeExit", () => {
  it.each([
    ["SIGTERM", 143],
    ["SIGINT", 130],
  ])("finishes before leaving on %s, with that signal's code", async (signal, code) => {
    const { leaving, left, send } = aProcess();
    let finished: () => void = () => undefined;

    finishBeforeExit(
      () =>
        new Promise((resolve) => {
          finished = resolve;
        }),
      leaving,
    );
    send(signal);
    await vi.advanceTimersByTimeAsync(100);

    expect(left).toEqual([]);

    finished();
    await vi.advanceTimersByTimeAsync(FINISHES_WITHIN_MS);

    expect(left).toEqual([code]);
  });

  it("leaves anyway when finishing fails", async () => {
    const { leaving, left, send } = aProcess();

    finishBeforeExit(() => Promise.reject(new Error("the database is gone")), leaving);
    send("SIGTERM");
    await vi.advanceTimersByTimeAsync(0);

    expect(left).toEqual([143]);
  });

  it("does not wait for ever for something that never finishes", async () => {
    const { leaving, left, send } = aProcess();

    finishBeforeExit(() => new Promise(() => undefined), leaving);
    send("SIGTERM");
    await vi.advanceTimersByTimeAsync(FINISHES_WITHIN_MS);

    expect(left).toEqual([143]);
  });
});
