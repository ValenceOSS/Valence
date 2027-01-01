import { AsyncLocalStorage } from "node:async_hooks";
import type { JobPauseStore } from "@ValenceServer/jobs/JobPauseStore";
import { randomUUID } from "node:crypto";
import { troubleWatch } from "@ValenceServer/sources/troubleWatch";
import { and, asc, eq, gt, inArray, isNull, lt, lte, notInArray, or, sql } from "drizzle-orm";
import { countAffected } from "@ValenceDatabase/countAffected";
import { insertUnlessPresent } from "@ValenceDatabase/insertUnlessPresent";
import { upsert } from "@ValenceDatabase/upsert";
import { JsonValueSchema } from "@ValenceContracts/schemas/JsonValue";
import { jobSchedule, queuedJob } from "@ValenceServer/db/Schema";
import { nextFiringOf } from "@ValenceServer/jobs/nextFiringOf";
import { verbatimMessage } from "@ValenceI18n/verbatimMessage";
import { toMessage } from "@ValenceI18n/toMessage";
import { MessageError } from "@ValenceI18n/MessageError";
import type { Message } from "@ValenceI18n/MessageSchema";
import { readJobPayload } from "@ValenceServer/jobs/readJobPayload";
import type { AnyDatabase } from "@ValenceDatabase/AnyDatabase";
import type { AnyValenceDatabase } from "@ValenceServer/db/AnyValenceDatabase";
import type { JobProgress, JobQueue, JobState } from "@ValenceServer/jobs/JobQueue";
import type { JsonValue } from "@ValenceContracts/schemas/JsonValue";
import { describeFailure } from "@ValenceServer/logging/describeFailure";

type JobHandler = (
  jobId: string,
  payload: { [key: string]: JsonValue },
  run: { attempt: number },
) => Promise<void>;

type FinishedJob = {
  kind: string;
  jobId: string;
  subject: string | null;
  reason: Message | null;
  wasStopped: boolean;
};

type KindOptions = {
  atOnce?: number;
  retries?: number;
  onePerSubject?: boolean;
};

type JobProgressEntry = {
  jobId: string;
  phase: Message;
  processed: number;
  total: number;
  item: string | null;
};

type CreateJobQueueOptions = {
  db: AnyValenceDatabase;
  handlers: Record<string, JobHandler>;
  perKind?: Record<string, KindOptions>;
  pollEveryMs?: number;
  beatEveryMs?: number;
  leaseMs?: number;
  givesUpAfterMs?: number;
  onProblem?: (message: string) => void;
  onStarted?: (entry: { kind: string; jobId: string; subject: string | null }) => Promise<void>;
  onProgress?: (entry: JobProgressEntry) => void;
  onFinished?: (finished: FinishedJob) => void;
  pauses?: JobPauseStore;
};

type QueuedJobRow = typeof queuedJob.$inferSelect;

type Outcome = { failure: Message | null; wasLeft: boolean };

const POLL_EVERY_MS = 1000;

const SCHEDULES_EVERY_MS = 15_000;

const FINISHED_KEPT_FOR_MS = 7 * 86_400_000;

const LONGEST_BACKOFF_SECONDS = 300;

const STOPPING_WAITS_MS = 2_000;

const BEAT_EVERY_MS = 10_000;

const LEASE_MS = 45_000;

const GIVES_UP_AFTER_MS = 60_000;

const FIRST_SAVE_RETRY_MS = 250;

const LONGEST_SAVE_RETRY_MS = 15_000;

const SETTLED_STATES = ["completed", "failed", "cancelled"];

const STATES: Record<string, JobState> = {
  queued: "queued",
  running: "running",
  completed: "completed",
  failed: "failed",
  cancelled: "failed",
};

/**
 * Reads what a job is about from its own payload — which library, which item — so that progress and
 * failures can be reported against something an operator recognises rather than against an
 * identifier.
 *
 * @param payload - What it was enqueued with.
 * @returns What the job is about, or null where its payload names nothing.
 */
const subjectOf = (payload: { [key: string]: JsonValue }): string | null =>
  typeof payload["libraryId"] === "string"
    ? payload["libraryId"]
    : typeof payload["subject"] === "string"
      ? payload["subject"]
      : null;

/**
 * Works out how long a job that failed waits before it is tried again: twice as long each time, from
 * ten seconds, and never more than five minutes.
 *
 * @param attempts - How many times it has run.
 * @returns The wait, in seconds.
 */
const backoffSeconds = (attempts: number): number =>
  Math.min(LONGEST_BACKOFF_SECONDS, 5 * 2 ** attempts);

/**
 * Starts the job queue and registers a worker for every kind of background work Valence does — scans,
 * previews, thumbnails, artwork, webhook deliveries. Work outlives the request that asked for it and
 * survives a restart, which is the whole reason a queue exists rather than a promise.
 *
 * The queue lives in two tables of Valence's own database, so it runs on whichever database the server
 * does. A worker claims the oldest job that is due with a row lock that skips rows another claim holds,
 * and a job waiting under a key gives the key up the moment it is claimed, so a second one of its kind
 * can queue behind it while it runs. Schedules are rows too, each holding the next moment it fires;
 * whichever check moves that moment on first is the one that sends the job.
 *
 * A running job carries the name of the queue running it and when that queue was last heard from. One
 * not heard from for a while has stopped or crashed, and its jobs are put back to wait, while a queue
 * that finds a job is no longer its own asks it to stop.
 *
 * `onStarted` is awaited and the other two are not, which is not an oversight. Everything said about
 * a run afterwards — its progress, and that it finished — is said about a row that has to exist
 * first, and these callbacks write to the database through a pool: two queries nobody waited for run
 * on whichever connections are free, in whichever order those finish. A job that takes milliseconds
 * therefore raced its own history. Waiting here puts the row in front of everything that amends it.
 *
 * @param options - The database to keep the queue in, and the handlers for each kind of job.
 * @returns The queue, ready to be enqueued against.
 */
const createJobQueue = ({
  db,
  handlers,
  perKind = {},
  pollEveryMs = POLL_EVERY_MS,
  beatEveryMs = BEAT_EVERY_MS,
  leaseMs = LEASE_MS,
  givesUpAfterMs = GIVES_UP_AFTER_MS,
  onProblem,
  onStarted,
  onProgress,
  onFinished,
  pauses,
}: CreateJobQueueOptions): JobQueue => {
  const me = randomUUID();
  const kinds = Object.keys(handlers);
  const progressByJobId = new Map<string, JobProgress>();
  const running = new Map<string, { kind: string; subject: string | null }>();
  const cancelled = new Set<string>();
  const leftBehind = new Set<string>();
  const begun = new Set<string>();
  const waysOut = new Map<string, () => void>();
  const givingUp = new Map<string, NodeJS.Timeout>();
  const paused = new Set<string>();
  const waking = new Set<() => void>();
  const runningAs = new AsyncLocalStorage<string>();
  let isEverythingPaused = false;

  const pausedOnRecord = new Set<string>();

  const keepThePauses = (): void => {
    void pauses
      ?.write({ isEverythingPaused, jobIds: [...paused, ...pausedOnRecord] })
      .catch(() => undefined);
  };

  const isHeld = (jobId: string): boolean =>
    !cancelled.has(jobId) && (isEverythingPaused || paused.has(jobId));

  const wakeTheHeld = (): void => {
    for (const wake of waking) {
      wake();
    }
  };
  const busy = new Map<string, number>();
  const inFlight = new Set<Promise<void>>();
  const timers: NodeJS.Timeout[] = [];

  let isWorking = false;
  let isStopping = false;
  let isPolling = false;
  let pollsAgain = false;
  let looking: Promise<void> = Promise.resolve();

  /**
   * Says what went wrong in the queue itself, as opposed to in a job.
   *
   * @param error - What was thrown.
   */
  const complain = (error: Error | string): void => {
    onProblem?.(error instanceof Error ? error.message : String(error));
  };

  /**
   * Asks a running job to stop, and stops waiting for it if it has not ended a while later, so that
   * one that hangs does not hold its kind's place for ever.
   *
   * @param jobId - The job.
   */
  const askToStop = (jobId: string): void => {
    cancelled.add(jobId);
    wakeTheHeld();

    if (!givingUp.has(jobId)) {
      givingUp.set(jobId, setTimeout(() => waysOut.get(jobId)?.(), givesUpAfterMs).unref());
    }
  };

  /**
   * Writes how a job ended, trying again for as long as the database refuses, since the job itself is
   * over and must be neither run again nor left marked as running.
   *
   * @param save - The write.
   * @returns Whether it was saved, which it is not where the server stops first.
   */
  const keepSaving = async (save: () => Promise<void>): Promise<boolean> => {
    for (let wait = FIRST_SAVE_RETRY_MS; ; wait = Math.min(wait * 2, LONGEST_SAVE_RETRY_MS)) {
      try {
        await save();

        return true;
      } catch (error) {
        complain(error instanceof Error ? error : String(error));

        if (isStopping) {
          return false;
        }
      }

      await new Promise((resolve) => {
        setTimeout(resolve, wait).unref();
      });
    }
  };

  /**
   * Takes the oldest job of a kind that is due, marking it running and giving up its key, or nothing
   * where none is waiting. A kind that runs one job per subject at a time passes over the subjects
   * it already has running, so one subject's backlog never holds every place.
   *
   * @param kind - The kind to take one of.
   * @returns The job, as it now stands.
   */
  const claim = (kind: string): Promise<QueuedJobRow | undefined> =>
    db.transaction(async (tx) => {
      const busy =
        perKind[kind]?.onePerSubject === true
          ? [...running.values()].flatMap((about) =>
              about.kind === kind && about.subject !== null ? [about.subject] : [],
            )
          : [];
      const [next] = await tx
        .select({ id: queuedJob.id })
        .from(queuedJob)
        .where(
          and(
            eq(queuedJob.kind, kind),
            eq(queuedJob.state, "queued"),
            lte(queuedJob.runAfter, new Date()),
            busy.length === 0 ? undefined : notInArray(queuedJob.subject, busy),
            running.size === 0 ? undefined : notInArray(queuedJob.id, [...running.keys()]),
          ),
        )
        .orderBy(asc(queuedJob.runAfter), asc(queuedJob.createdAt))
        .limit(1)
        .for("update", { skipLocked: true });

      if (next === undefined) {
        return undefined;
      }

      await tx
        .update(queuedJob)
        .set({
          state: "running",
          waitingKey: null,
          attempts: sql`${queuedJob.attempts} + 1`,
          claimedBy: me,
          heardFromAt: new Date(),
        })
        .where(eq(queuedJob.id, next.id));

      const [taken] = await tx.select().from(queuedJob).where(eq(queuedJob.id, next.id)).limit(1);

      return taken;
    });

  /**
   * Picks out a job this queue is running, and not one another queue has since taken over.
   *
   * @param jobId - The job.
   * @returns The condition its row satisfies.
   */
  const stillMine = (jobId: string) =>
    and(eq(queuedJob.id, jobId), eq(queuedJob.state, "running"), eq(queuedJob.claimedBy, me));

  /**
   * Records how a job ended.
   *
   * @param jobId - The job.
   * @param state - How it ended.
   * @param reason - What went wrong, where something did.
   */
  const settle = async (
    jobId: string,
    state: "completed" | "failed" | "cancelled",
    reason: string | null,
  ): Promise<void> => {
    await db
      .update(queuedJob)
      .set({ state, finishedAt: new Date(), ...(reason === null ? {} : { lastError: reason }) })
      .where(stillMine(jobId));
  };

  /**
   * Puts a job that failed back on its queue for a later try, or marks it failed for good once it has
   * had every try it was allowed.
   *
   * @param job - The job, as it was claimed.
   * @param reason - What went wrong.
   */
  const retryOrFail = async (job: QueuedJobRow, reason: string): Promise<void> => {
    if (job.attempts > job.retryLimit) {
      await settle(job.id, "failed", reason);

      return;
    }

    await db
      .update(queuedJob)
      .set({
        state: "queued",
        lastError: reason,
        runAfter: new Date(Date.now() + backoffSeconds(job.attempts) * 1000),
        claimedBy: null,
        heardFromAt: null,
      })
      .where(stillMine(job.id));
  };

  /**
   * Stops a job that failed, wherever it has got to since: failed for good, waiting to be tried again,
   * or taken up by another queue, which stops it once it finds the job is no longer its own.
   *
   * @param jobId - The job.
   */
  const stopAfterFailing = async (jobId: string): Promise<void> => {
    await db
      .update(queuedJob)
      .set({ state: "cancelled", finishedAt: new Date() })
      .where(
        and(eq(queuedJob.id, jobId), inArray(queuedJob.state, ["queued", "running", "failed"])),
      );
  };

  /**
   * Gives back every job this queue is still running, for the next server to take up. The try is not
   * counted, since nothing was wrong with the job. One that was asked to stop is stopped, and one
   * that had begun and whose kind is never tried again is failed.
   *
   * @param jobId - The one job to give back, or every one where none is named.
   */
  const giveBack = async (jobId?: string): Promise<void> => {
    const mine = and(
      eq(queuedJob.claimedBy, me),
      eq(queuedJob.state, "running"),
      jobId === undefined ? undefined : eq(queuedJob.id, jobId),
    );

    if (cancelled.size > 0) {
      await db
        .update(queuedJob)
        .set({ state: "cancelled", finishedAt: new Date() })
        .where(and(mine, inArray(queuedJob.id, [...cancelled])));
    }

    if (begun.size > 0) {
      await db
        .update(queuedJob)
        .set({
          state: "failed",
          finishedAt: new Date(),
          // oxlint-disable-next-line valence/no-hard-coded-strings -- kept in the queue's own table for whoever reads it, never shown
          lastError: "The server stopped.",
        })
        .where(and(mine, eq(queuedJob.retryLimit, 0), inArray(queuedJob.id, [...begun])));
    }

    await db
      .update(queuedJob)
      .set({
        state: "queued",
        attempts: sql`${queuedJob.attempts} - 1`,
        claimedBy: null,
        heardFromAt: null,
      })
      .where(mine);
  };

  /**
   * Puts back to wait every job whose queue has not been heard from for a while, or marks it failed
   * where it has had every try it was allowed.
   */
  const takeBackTheLost = async (): Promise<void> => {
    const lost = and(
      eq(queuedJob.state, "running"),
      or(isNull(queuedJob.heardFromAt), lt(queuedJob.heardFromAt, new Date(Date.now() - leaseMs))),
      running.size === 0 ? undefined : notInArray(queuedJob.id, [...running.keys()]),
    );

    await db
      .update(queuedJob)
      .set({
        state: "failed",
        finishedAt: new Date(),
        // oxlint-disable-next-line valence/no-hard-coded-strings -- kept in the queue's own table for whoever reads it, never shown
        lastError: "The server stopped.",
      })
      .where(and(lost, gt(queuedJob.attempts, queuedJob.retryLimit)));

    await db
      .update(queuedJob)
      .set({ state: "queued", claimedBy: null, heardFromAt: null })
      .where(lost);
  };

  /**
   * Says this queue is still working on the jobs it is running, and asks any that are no longer its
   * own to stop.
   */
  const beat = async (): Promise<void> => {
    const ids = [...running.keys()];

    if (ids.length === 0 || isStopping) {
      return;
    }

    const mine = and(
      inArray(queuedJob.id, ids),
      eq(queuedJob.state, "running"),
      eq(queuedJob.claimedBy, me),
    );

    await db.update(queuedJob).set({ heardFromAt: new Date() }).where(mine);

    const kept = new Set(
      (await db.select({ id: queuedJob.id }).from(queuedJob).where(mine)).map(({ id }) => id),
    );

    for (const id of ids) {
      if (!kept.has(id) && running.has(id)) {
        askToStop(id);
      }
    }
  };

  /**
   * Runs a job's handler and says how it went, or that it was left running after it ignored being
   * asked to stop.
   *
   * @param kind - Its kind.
   * @param job - The job, as it was claimed.
   * @returns How it went.
   */
  const outcomeOf = (kind: string, job: QueuedJobRow): Promise<Outcome> => {
    const handler = handlers[kind];
    const payload = readJobPayload(JsonValueSchema.catch(null).parse(job.payload));

    const handled = async (): Promise<Outcome> => {
      try {
        await onStarted?.({ kind, jobId: job.id, subject: job.subject });

        if (handler !== undefined) {
          await runningAs.run(job.id, () => handler(job.id, payload, { attempt: job.attempts }));
        }

        return { failure: null, wasLeft: false };
      } catch (error) {
        return {
          failure:
            error instanceof MessageError
              ? error.translatable
              : error instanceof Error
                ? verbatimMessage(describeFailure(error))
                : toMessage("server.jobs.jobQueue.theJobFailed"),
          wasLeft: false,
        };
      } finally {
        if (leftBehind.delete(job.id)) {
          cancelled.delete(job.id);
        }
      }
    };

    return Promise.race([
      handled(),
      new Promise<Outcome>((resolve) => {
        waysOut.set(job.id, () => {
          leftBehind.add(job.id);
          resolve({ failure: null, wasLeft: true });
        });
      }),
    ]);
  };

  /**
   * Runs one claimed job to the end, telling whoever is listening that it started and how it ended. A
   * job that fails while the server is stopping was cut short, so it is left to be given back.
   *
   * @param kind - Its kind.
   * @param job - The job, as it was claimed.
   */
  const run = async (kind: string, job: QueuedJobRow): Promise<void> => {
    if (pausedOnRecord.delete(job.id)) {
      paused.add(job.id);
    }

    try {
      const { failure, wasLeft } = await outcomeOf(kind, job);

      waysOut.delete(job.id);

      const wasStopped = cancelled.has(job.id);

      if (wasLeft) {
        // oxlint-disable-next-line valence/no-hard-coded-strings -- written to the server's log, which stays English
        complain(`${kind} did not stop when it was asked to, so the queue went on without it`);
      }

      if (failure !== null && isStopping && !wasStopped) {
        return;
      }

      onFinished?.({
        kind,
        jobId: job.id,
        subject: job.subject,
        reason: wasStopped ? null : failure,
        wasStopped,
      });

      const isSaved = await keepSaving(() =>
        cancelled.has(job.id) && (failure !== null || wasLeft)
          ? settle(job.id, "cancelled", null)
          : failure === null
            ? settle(job.id, "completed", null)
            : retryOrFail(job, failure.message),
      );

      if (failure !== null && cancelled.has(job.id)) {
        await keepSaving(() => stopAfterFailing(job.id));
      }

      if (isSaved) {
        begun.delete(job.id);
      }
    } finally {
      running.delete(job.id);
      progressByJobId.delete(job.id);
      waysOut.delete(job.id);
      clearTimeout(givingUp.get(job.id));
      givingUp.delete(job.id);

      if (!leftBehind.has(job.id)) {
        cancelled.delete(job.id);
      }

      if (paused.delete(job.id)) {
        keepThePauses();
      }
    }
  };

  /**
   * Starts a claimed job without waiting for it, holding one of its kind's places until it ends and
   * looking for more work as soon as it does. It runs outside whatever read happened to wake the
   * queue, so a site failing during the job is not taken for that read's trouble.
   *
   * @param kind - Its kind.
   * @param job - The job, as it was claimed.
   */
  const begin = (kind: string, job: QueuedJobRow): void => {
    busy.set(kind, (busy.get(kind) ?? 0) + 1);
    running.set(job.id, { kind, subject: job.subject });
    begun.add(job.id);

    const settled = troubleWatch
      .outside(() => run(kind, job))
      .catch(complain)
      .finally(() => {
        busy.set(kind, (busy.get(kind) ?? 1) - 1);
        inFlight.delete(settled);
        void poll();
      });

    inFlight.add(settled);
  };

  /**
   * Finds which kinds have both work that is due and a place to run it, in one read.
   *
   * @returns The kinds.
   */
  const kindsToClaim = async (): Promise<string[]> => {
    const withRoom = kinds.filter((kind) => (busy.get(kind) ?? 0) < (perKind[kind]?.atOnce ?? 1));

    if (withRoom.length === 0) {
      return [];
    }

    const due = await db
      .selectDistinct({ kind: queuedJob.kind })
      .from(queuedJob)
      .where(
        and(
          inArray(queuedJob.kind, withRoom),
          eq(queuedJob.state, "queued"),
          lte(queuedJob.runAfter, new Date()),
        ),
      );
    const waiting = new Set(due.map(({ kind }) => kind));

    return withRoom.filter((kind) => waiting.has(kind));
  };

  /**
   * Claims and starts as much due work as every kind has room for.
   */
  const claimWhatFits = async (): Promise<void> => {
    for (const kind of await kindsToClaim()) {
      const room = perKind[kind]?.atOnce ?? 1;

      while ((busy.get(kind) ?? 0) < room) {
        const job = await claim(kind);

        if (job === undefined) {
          break;
        }

        if (isStopping) {
          await giveBack(job.id);

          return;
        }

        begin(kind, job);
      }
    }
  };

  /**
   * Looks for work. A look asked for while one is already going makes that one look again once it
   * is done, rather than running beside it.
   */
  const poll = async (): Promise<void> => {
    if (!isWorking || isStopping) {
      return;
    }

    if (isPolling) {
      pollsAgain = true;

      return;
    }

    isPolling = true;

    try {
      looking = claimWhatFits();
      await looking;
    } catch (error) {
      complain(error instanceof Error ? error : String(error));
    } finally {
      isPolling = false;
    }

    if (pollsAgain) {
      pollsAgain = false;
      await poll();
    }
  };

  /**
   * Sends the job for every schedule whose moment has come and moves each on to its next, then
   * forgets jobs that ended long enough ago that nobody will ask about them.
   */
  const fireSchedules = async (): Promise<void> => {
    const now = new Date();
    const due = await db.select().from(jobSchedule).where(lte(jobSchedule.nextRunAt, now));

    for (const schedule of due) {
      try {
        await db.transaction(async (tx) => {
          const moved = await tx
            .update(jobSchedule)
            .set({ nextRunAt: nextFiringOf(schedule.cron, schedule.timezone, now) })
            .where(
              and(
                eq(jobSchedule.queueName, schedule.queueName),
                eq(jobSchedule.key, schedule.key),
                eq(jobSchedule.nextRunAt, schedule.nextRunAt),
              ),
            );

          if (countAffected(moved) > 0) {
            await write(tx, schedule.queueName, {}, schedule.queueName, undefined);
          }
        });
      } catch (error) {
        complain(error instanceof Error ? error : String(error));
      }
    }

    await db
      .delete(queuedJob)
      .where(
        and(
          inArray(queuedJob.state, SETTLED_STATES),
          lt(queuedJob.finishedAt, new Date(now.getTime() - FINISHED_KEPT_FOR_MS)),
        ),
      );

    if (due.length > 0) {
      void poll();
    }
  };

  /**
   * Writes a job onto its queue, optionally under a key that keeps a second of its kind from waiting
   * behind it and optionally held back for a while.
   *
   * @param into - The database, or the transaction to write it in.
   * @param kind - The queue to put it on.
   * @param payload - What the job needs to know.
   * @param singletonKey - What it collapses against, where it should collapse at all.
   * @param startAfter - How many seconds to leave it before it may be picked up.
   * @returns The id of the job, or null where something already held the key.
   */
  const write = async (
    into: AnyDatabase,
    kind: string,
    payload: { [key: string]: JsonValue },
    singletonKey: string | undefined,
    startAfter: number | undefined,
  ): Promise<string | null> => {
    const id = randomUUID();
    const values = {
      id,
      kind,
      payload,
      subject: subjectOf(payload),
      state: "queued",
      waitingKey: singletonKey ?? null,
      retryLimit: perKind[kind]?.retries ?? 2,
      runAfter: new Date(Date.now() + (startAfter ?? 0) * 1000),
    };

    if (singletonKey === undefined) {
      await into.insert(queuedJob).values(values);
    } else {
      await insertUnlessPresent(into, queuedJob, {
        values: [values],
        target: [queuedJob.kind, queuedJob.waitingKey],
      });

      const [kept] = await into
        .select({ id: queuedJob.id })
        .from(queuedJob)
        .where(eq(queuedJob.id, id))
        .limit(1);

      if (kept === undefined) {
        return null;
      }
    }

    return id;
  };

  /**
   * Puts a job on its queue as `write` does, and looks for work at once where it may start now.
   *
   * @param kind - The queue to put it on.
   * @param payload - What the job needs to know.
   * @param singletonKey - What it collapses against, where it should collapse at all.
   * @param startAfter - How many seconds to leave it before it may be picked up.
   * @returns The id of the job, or null where something already held the key.
   */
  const send = async (
    kind: string,
    payload: { [key: string]: JsonValue },
    singletonKey: string | undefined,
    startAfter: number | undefined,
  ): Promise<string | null> => {
    const id = await write(db, kind, payload, singletonKey, startAfter);

    if (id !== null && startAfter === undefined) {
      void poll();
    }

    return id;
  };

  /**
   * Reads where a job has got to.
   *
   * @param jobId - The job.
   * @returns Its state, or nothing where there is no such job.
   */
  const stateOf = async (jobId: string): Promise<string | null> => {
    const [row] = await db
      .select({ state: queuedJob.state })
      .from(queuedJob)
      .where(eq(queuedJob.id, jobId))
      .limit(1);

    return row?.state ?? null;
  };

  return {
    startWorking: async () => {
      const kept = await pauses?.read().catch(() => null);

      isEverythingPaused = kept?.isEverythingPaused ?? false;

      for (const jobId of kept?.jobIds ?? []) {
        pausedOnRecord.add(jobId);
      }

      await takeBackTheLost();

      isWorking = true;

      timers.push(
        setInterval(() => {
          void poll();
        }, pollEveryMs),
        setInterval(() => {
          fireSchedules().catch(complain);
        }, SCHEDULES_EVERY_MS),
        setInterval(() => {
          beat().then(takeBackTheLost).catch(complain);
        }, beatEveryMs),
      );

      for (const timer of timers) {
        timer.unref();
      }

      await fireSchedules().catch(complain);
      await poll();
    },

    enqueue: (kind, payload, singletonKey) => send(kind, payload, singletonKey, undefined),

    enqueueAfter: (kind, payload, seconds, singletonKey) =>
      send(kind, payload, singletonKey, seconds),

    readState: async (jobId) => {
      const state = await stateOf(jobId);

      return state === null ? "unknown" : (STATES[state] ?? "unknown");
    },

    readProgress: (jobId) => progressByJobId.get(jobId) ?? null,

    listRunning: () =>
      [...running].map(([jobId, about]) => ({
        jobId,
        kind: about.kind,
        subject: about.subject,
        progress: progressByJobId.get(jobId) ?? null,
        isPaused: isHeld(jobId),
      })),

    liveJob: async (kind, subject) => {
      for (const [jobId, about] of running) {
        if (about.kind === kind && (subject === undefined || about.subject === subject)) {
          return jobId;
        }
      }

      const [waiting] = await db
        .select({ id: queuedJob.id })
        .from(queuedJob)
        .where(
          and(
            eq(queuedJob.kind, kind),
            eq(queuedJob.state, "queued"),
            subject === undefined ? undefined : eq(queuedJob.subject, subject),
          ),
        )
        .orderBy(asc(queuedJob.createdAt))
        .limit(1);

      return waiting?.id ?? null;
    },

    cancel: async (jobId) => {
      if (running.has(jobId)) {
        askToStop(jobId);

        return true;
      }

      const dropped = await db
        .update(queuedJob)
        .set({ state: "cancelled", finishedAt: new Date() })
        .where(and(eq(queuedJob.id, jobId), inArray(queuedJob.state, ["queued", "running"])));

      return countAffected(dropped) > 0;
    },

    countWaiting: async (kind, subject) => {
      const [counted] = await db
        .select({ waiting: sql<number>`count(*)` })
        .from(queuedJob)
        .where(
          and(
            eq(queuedJob.kind, kind),
            eq(queuedJob.subject, subject),
            inArray(queuedJob.state, ["queued", "running"]),
          ),
        );

      return Number(counted?.waiting ?? 0);
    },

    cancelFor: async (subject) => {
      let stopped = 0;

      for (const [jobId, about] of running) {
        if (about.subject === subject) {
          askToStop(jobId);
          stopped += 1;
        }
      }

      const dropped = await db
        .update(queuedJob)
        .set({ state: "cancelled", finishedAt: new Date() })
        .where(and(eq(queuedJob.subject, subject), eq(queuedJob.state, "queued")));

      return stopped + countAffected(dropped);
    },

    isCancelled: (jobId) => cancelled.has(jobId),

    pause: (jobId) => {
      if (!running.has(jobId)) {
        return false;
      }

      paused.add(jobId);
      keepThePauses();

      return true;
    },

    resume: (jobId) => {
      const wasPaused = paused.delete(jobId);

      keepThePauses();
      wakeTheHeld();

      return wasPaused;
    },

    pauseAll: () => {
      isEverythingPaused = true;
      keepThePauses();
    },

    resumeAll: () => {
      isEverythingPaused = false;
      keepThePauses();
      wakeTheHeld();
    },

    isEverythingPaused: () => isEverythingPaused,

    isPaused: (jobId) => isHeld(jobId),

    untilResumed: (jobId) =>
      isHeld(jobId)
        ? new Promise<void>((resolve) => {
            const wake = () => {
              if (!isHeld(jobId)) {
                waking.delete(wake);
                resolve();
              }
            };

            waking.add(wake);
          })
        : Promise.resolve(),

    currentJob: () => runningAs.getStore() ?? null,

    reportProgress: (jobId, phase, processed, total, item = null) => {
      if (leftBehind.has(jobId)) {
        return;
      }

      progressByJobId.set(jobId, { phase, processed, total, item });
      onProgress?.({ jobId, phase, processed, total, item });
    },

    setSchedule: async (queueName, key, cron, timezone) => {
      const nextRunAt = nextFiringOf(cron, timezone, new Date());

      await upsert(db, jobSchedule, {
        values: [{ queueName, key, cron, timezone, nextRunAt }],
        target: [jobSchedule.queueName, jobSchedule.key],
        set: { cron, timezone, nextRunAt },
      });
    },

    clearSchedule: async (queueName, key) => {
      await db
        .delete(jobSchedule)
        .where(and(eq(jobSchedule.queueName, queueName), eq(jobSchedule.key, key)));
    },

    listSchedules: async () => {
      const schedules = await db.select().from(jobSchedule);

      return schedules.map((schedule) => ({
        queueName: schedule.queueName,
        key: schedule.key,
        cron: schedule.cron,
        timezone: schedule.timezone,
      }));
    },

    stop: async () => {
      isStopping = true;

      for (const timer of timers) {
        clearInterval(timer);
      }

      await Promise.race([
        Promise.allSettled([...inFlight, looking]),
        new Promise((resolve) => {
          setTimeout(resolve, STOPPING_WAITS_MS).unref();
        }),
      ]);

      await giveBack().catch(complain);
    },
  };
};

export type { FinishedJob, JobHandler, JobProgressEntry };

export { createJobQueue };
