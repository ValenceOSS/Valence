import { createInertJobQueue } from "@ValenceServer/jobs/createInertJobQueue";
import { createJobScheduleService } from "@ValenceServer/jobs/createJobScheduleService";
import { createMemoryJobTriggerStore } from "@ValenceServer/jobs/createMemoryJobTriggerStore";
import type { JobDefinition } from "@ValenceServer/jobs/jobDefinitions";
import type { JobScheduleService } from "@ValenceServer/jobs/JobScheduleService";

/**
 * Triggers held in memory and a queue that swallows what it is given, so the admin routes can be
 * exercised without Postgres or a worker. The schedule reads back exactly as it was written; nothing
 * it schedules ever runs.
 *
 * @param definitions - The jobs to offer, where not every one.
 */
const createMemoryJobScheduleService = (
  definitions?: readonly JobDefinition[],
): JobScheduleService =>
  createJobScheduleService({
    store: createMemoryJobTriggerStore(),
    jobs: createInertJobQueue(),
    readTimezone: () => Promise.resolve("UTC"),
    ...(definitions === undefined ? {} : { definitions }),
  });

export { createMemoryJobScheduleService };
