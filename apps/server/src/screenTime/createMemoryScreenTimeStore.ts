import type { ScreenTimeDay } from "@ValenceContracts/schemas/ScreenTime";
import { emptyDay } from "@ValenceServer/screenTime/emptyDay";
import { limitsAnything } from "@ValenceServer/screenTime/limitsAnything";
import { SECONDS_COLUMN_OF } from "@ValenceServer/screenTime/SECONDS_COLUMN_OF";
import type { HeldRules, ScreenTimeStore } from "@ValenceServer/screenTime/ScreenTimeStore";

/**
 * Each profile's screen-time rules and what it played each day, held in memory for tests and for a
 * server running without a database.
 *
 * @returns The store.
 */
const createMemoryScreenTimeStore = (): ScreenTimeStore => {
  const rules = new Map<string, HeldRules>();
  const days = new Map<string, ScreenTimeDay>();

  const dayOf = (profileId: string, day: string): ScreenTimeDay => {
    const key = `${profileId} ${day}`;
    const held = days.get(key) ?? emptyDay(day);

    days.set(key, held);

    return held;
  };

  return {
    rulesOf: (profileId) => Promise.resolve(rules.get(profileId) ?? null),

    ruled: () =>
      Promise.resolve(new Map([...rules].filter(([, held]) => limitsAnything(held.rules)))),

    setRules: (profileId, set) => {
      if (set === null) {
        rules.delete(profileId);
      } else {
        rules.set(profileId, { rules: set, lateUntil: rules.get(profileId)?.lateUntil ?? null });
      }

      return Promise.resolve();
    },

    putOffBedtime: (profileId, until) => {
      const held = rules.get(profileId);

      if (held !== undefined) {
        rules.set(profileId, { ...held, lateUntil: until });
      }

      return Promise.resolve();
    },

    daysOf: (profileId, wanted) =>
      Promise.resolve(wanted.map((day) => ({ ...dayOf(profileId, day) }))),

    addUse: (profileId, day, kind, seconds) => {
      const held = dayOf(profileId, day);

      held[SECONDS_COLUMN_OF[kind]] += seconds;

      return Promise.resolve();
    },

    addExtra: (profileId, day, seconds) => {
      dayOf(profileId, day).extraSeconds += seconds;

      return Promise.resolve();
    },
  };
};

export { createMemoryScreenTimeStore };
