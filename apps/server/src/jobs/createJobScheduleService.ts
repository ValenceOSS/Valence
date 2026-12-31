import { JOB_DEFINITIONS, scheduleQueueNameFor } from "@ValenceServer/jobs/jobDefinitions";
import type { JobDefinition } from "@ValenceServer/jobs/jobDefinitions";
import { toCron } from "@ValenceServer/jobs/scheduleTrigger";
import type { JobQueue } from "@ValenceServer/jobs/JobQueue";
import type { JobScheduleService } from "@ValenceServer/jobs/JobScheduleService";
import type { JobTriggerStore } from "@ValenceServer/jobs/JobTriggerStore";

type CreateJobScheduleServiceOptions = {
  store: JobTriggerStore;
  jobs: JobQueue;
  readTimezone: () => Promise<string>;
  definitions?: readonly JobDefinition[];
};

/**
 * Keeps each job kind's schedule in step with what an operator has configured: registering what
 * should run on a clock, removing what should not, and answering what is currently set.
 *
 * @param options - The queue to schedule on, the store the triggers are kept in, and the jobs this
 * server offers.
 * @returns The schedule service.
 */
const createJobScheduleService = ({
  store,
  jobs,
  readTimezone,
  definitions = JOB_DEFINITIONS,
}: CreateJobScheduleServiceOptions): JobScheduleService => {
  const ownedQueueNames = new Set(
    JOB_DEFINITIONS.map((definition) => scheduleQueueNameFor(definition.kind)),
  );

  const isSchedulable = (kind: string): boolean =>
    definitions.some((definition) => definition.kind === kind && definition.schedulable);

  const reconcile = async (): Promise<void> => {
    const timezone = await readTimezone();
    const stored = await store.list();
    const wanted = new Map<string, { queueName: string; cron: string }>();

    for (const row of stored) {
      const cron = toCron(row.trigger);

      if (cron !== null && isSchedulable(row.kind)) {
        wanted.set(row.id, { queueName: scheduleQueueNameFor(row.kind), cron });
      }
    }

    const existing = await jobs.listSchedules();

    for (const schedule of existing) {
      if (ownedQueueNames.has(schedule.queueName) && !wanted.has(schedule.key)) {
        await jobs.clearSchedule(schedule.queueName, schedule.key);
      }
    }

    for (const [key, { queueName, cron }] of wanted) {
      await jobs.setSchedule(queueName, key, cron, timezone);
    }
  };

  return {
    timezone: readTimezone,

    list: async () => {
      const stored = await store.list();

      return definitions.map((definition) => ({
        kind: definition.kind,
        triggers: stored
          .filter((row) => row.kind === definition.kind)
          .map((row) => ({ id: row.id, trigger: row.trigger })),
      }));
    },

    add: async (kind, trigger) => {
      if (!isSchedulable(kind)) {
        return null;
      }

      const stored = await store.add(kind, trigger);

      await reconcile();

      return { id: stored.id, trigger: stored.trigger };
    },

    remove: async (kind, triggerId) => {
      if (!(await store.remove(kind, triggerId))) {
        return false;
      }

      await reconcile();

      return true;
    },

    sync: async () => {
      await reconcile();

      const stored = await store.list();
      const startupKinds = new Set(
        stored.filter((row) => row.trigger.kind === "startup").map((row) => row.kind),
      );

      return definitions
        .filter((definition) => startupKinds.has(definition.kind) && definition.schedulable)
        .map((definition) => definition.kind);
    },
  };
};

export { createJobScheduleService };
