import { createExpiringCache } from "@ValenceServer/library/createExpiringCache";
import { JsonValueSchema } from "@ValenceContracts/schemas/JsonValue";
import type { z } from "zod";
import type { DiskAnswers } from "@ValenceServer/sources/createDiskAnswers";
import { troubleWatch } from "@ValenceServer/sources/troubleWatch";
import type { Watched } from "@ValenceServer/sources/createTroubleWatch";
import type { TroubleReason } from "@ValenceServer/sources/SourceTrouble";

type AnswerKeeper<Answer> = {
  keep: (key: string, read: () => Promise<Answer>) => Promise<Answer>;
  refresh: (key: string, read: () => Promise<Answer>) => Promise<void>;
  warm: (key: string, read: () => Promise<Answer>) => Promise<boolean>;
  holds: (key: string) => boolean;
  forgetWhere: (isForgotten: (key: string) => boolean) => void;
  clear: () => void;
};

type AnswerKeeperOptions<Answer> = {
  holds?: number;
  now?: () => number;
  stored?: { answers: DiskAnswers; schema: z.ZodType<Answer>; livesForMs: number };
};

const TROUBLE_LASTS_MS = 60_000;

const PASSING: ReadonlySet<TroubleReason> = new Set(["rateLimited", "faulty", "unreachable"]);

/**
 * Keeps what a site answered for a while, so the same question is asked once — and keeps what was
 * answered while the site was failing for no more than a minute, saying why to everyone who reads
 * it.
 *
 * A rate limit, a fault or an unreachable site is kept that minute so a scan asking the same thing
 * for every episode, or a calendar asking for every series, does not hammer a site that is already
 * struggling, and is then asked again rather than handed back for as long as an answer would have
 * lasted. A missing or refused key is not kept at all, since asking again costs nothing until the
 * key is fixed and should work the moment it is. A read that threw is not kept either.
 *
 * An answer can be refreshed before it runs out, by asking again while the one kept goes on being
 * handed out, so whoever asks in the meantime never waits on the site; a refresh that fails or
 * meets trouble keeps the answer it had for as long again, so a site having a bad moment means a
 * while longer on the last good answer rather than somebody waiting on the site once it runs out.
 *
 * An answer can also be warmed — read ahead of anybody asking, from disk where it is kept there —
 * without anybody who asks meanwhile waiting on that read: they ask for themselves, so a page is
 * never held behind work done only in case it was wanted.
 *
 * @param livesForMs - How long an answer is kept.
 * @param options - How many answers to hold at most, what the time is, and where on disk answers
 *   are kept to outlive a restart — read back only where they still match what they should be, and
 *   only an answer the site gave without trouble kept, never one read back, so an answer asked for
 *   often still runs out.
 * @returns The keeper.
 */
const createAnswerKeeper = <Answer>(
  livesForMs: number,
  options: AnswerKeeperOptions<Answer> = {},
): AnswerKeeper<Answer> => {
  const { stored } = options;
  const kept = createExpiringCache<Promise<Watched<Answer>>>(livesForMs, options);
  const troubled = createExpiringCache<Promise<Watched<Answer>>>(TROUBLE_LASTS_MS, options);

  const forget = (key: string, reading: Promise<Watched<Answer>>) => {
    if (kept.get(key) === reading) {
      kept.delete(key);
    }
  };

  const recall = async (key: string): Promise<{ value: Answer } | null> => {
    if (stored === undefined) {
      return null;
    }

    const recalled = stored.schema.safeParse(await stored.answers.read(key, stored.livesForMs));

    return recalled.success ? { value: recalled.data } : null;
  };

  const remember = (key: string, value: Answer) => {
    const kept = JsonValueSchema.safeParse(value);

    if (stored !== undefined && kept.success) {
      void stored.answers.write(key, kept.data);
    }
  };

  const start = (key: string, read: () => Promise<Answer>) => {
    let isRecalled = false;
    const reading = troubleWatch.during(async () => {
      const recalled = await recall(key);

      if (recalled === null) {
        return read();
      }

      isRecalled = true;

      return recalled.value;
    });

    kept.set(key, reading);

    void reading.then(
      ({ value, trouble }) => {
        if (trouble === null) {
          if (!isRecalled) {
            remember(key, value);
          }

          return;
        }

        forget(key, reading);

        if (PASSING.has(trouble.reason)) {
          troubled.set(key, reading);
        }
      },
      () => {
        forget(key, reading);
      },
    );

    return reading;
  };

  return {
    keep: async (key, read) => {
      const { value, trouble } = await (kept.get(key) ?? troubled.get(key) ?? start(key, read));

      if (trouble !== null) {
        troubleWatch.report(trouble);
      }

      return value;
    },

    refresh: async (key, read) => {
      const fresh = await troubleWatch.during(read).catch(() => null);

      if (fresh === null || fresh.trouble !== null) {
        const held = kept.get(key);

        if (held !== undefined) {
          kept.set(key, held);
        }

        return;
      }

      kept.set(key, Promise.resolve(fresh));
      remember(key, fresh.value);
    },

    warm: async (key, read) => {
      if (kept.get(key) !== undefined) {
        return true;
      }

      const recalled = await recall(key);

      if (recalled !== null) {
        kept.set(key, Promise.resolve({ value: recalled.value, trouble: null }));

        return true;
      }

      const fresh = await troubleWatch.contain(read).catch(() => null);

      if (fresh === null || fresh.trouble !== null) {
        return false;
      }

      if (kept.get(key) === undefined) {
        kept.set(key, Promise.resolve(fresh));
      }

      remember(key, fresh.value);

      return true;
    },

    holds: (key) => kept.get(key) !== undefined || troubled.get(key) !== undefined,

    forgetWhere: (isForgotten) => {
      kept.forgetWhere(isForgotten);
      troubled.forgetWhere(isForgotten);
    },

    clear: () => {
      kept.clear();
      troubled.clear();
    },
  };
};

export type { AnswerKeeper };

export { createAnswerKeeper };
