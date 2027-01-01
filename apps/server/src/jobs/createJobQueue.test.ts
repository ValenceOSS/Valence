import { verbatimMessage } from "@ValenceI18n/verbatimMessage";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";
import { aMigratedDatabase } from "@ValenceServer/db/aMigratedDatabase";
import { jobSchedule, queuedJob } from "@ValenceServer/db/Schema";
import { createJobQueue } from "@ValenceServer/jobs/createJobQueue";
import { troubleWatch } from "@ValenceServer/sources/troubleWatch";
import type { JobQueue } from "@ValenceServer/jobs/JobQueue";
import type { JobPauses } from "@ValenceServer/jobs/JobPauseStore";

const STARTING_POSTGRES_MS = 60_000;

const CHECK_DISK = "server.checkDiskSpace";

const SCAN = "library.scan";

const TRICKPLAY = "library.regenerateTrickplay";

type Database = Awaited<ReturnType<typeof aMigratedDatabase>>;

type Gate = { passed: Promise<void>; open: () => void; fail: (error: Error) => void };

/**
 * Builds a promise a test opens or breaks when it chooses, to hold a job running for as long as the
 * test needs it to be.
 *
 * @returns The promise, and the two ways to settle it.
 */
const aGate = (): Gate => {
  let open = (): void => {};
  let fail: (error: Error) => void = () => {};
  const passed = new Promise<void>((resolve, reject) => {
    open = resolve;
    fail = reject;
  });

  return { passed, open, fail };
};

let db: Database;

const started: JobQueue[] = [];

/**
 * Starts a queue on the test's database that looks for work every few milliseconds, and remembers it
 * so it is stopped after the test.
 *
 * @param options - Everything but the database.
 * @returns The queue.
 */
const aQueue = (options: Omit<Parameters<typeof createJobQueue>[0], "db">): JobQueue => {
  const queue = createJobQueue({ db, pollEveryMs: 5, ...options });

  started.push(queue);

  return queue;
};

/**
 * Reads a job's row as it stands.
 *
 * @param id - The job.
 * @returns Its row.
 */
const rowOf = async (id: string | null) => {
  const [row] = await db
    .select()
    .from(queuedJob)
    .where(eq(queuedJob.id, id ?? ""))
    .limit(1);

  return row;
};

beforeAll(async () => {
  db = await aMigratedDatabase();
}, STARTING_POSTGRES_MS);

beforeEach(async () => {
  await db.delete(queuedJob);
  await db.delete(jobSchedule);
});

afterEach(async () => {
  await Promise.all(started.map((queue) => queue.stop()));
  started.length = 0;
});

describe("createJobQueue", () => {
  it("runs a job that carries nothing, which is every job on a clock", async () => {
    const handler = vi.fn(() => Promise.resolve());
    const queue = aQueue({ handlers: { [CHECK_DISK]: handler } });

    await queue.startWorking();

    const id = await queue.enqueue(CHECK_DISK, {});

    await vi.waitFor(() => {
      expect(handler).toHaveBeenCalledWith(id, {}, { attempt: 1 });
    });
  });

  it("runs a job outside the read that queued it, so its trouble is not that read’s", async () => {
    const ran = aGate();
    const queue = aQueue({
      handlers: {
        [CHECK_DISK]: () => {
          troubleWatch.report({ source: "TMDB", reason: "faulty" });
          ran.open();

          return Promise.resolve();
        },
      },
    });

    await queue.startWorking();

    const { trouble } = await troubleWatch.during(async () => {
      await queue.enqueue(CHECK_DISK, {});
      await ran.passed;
    });

    expect(trouble).toBeNull();
  });

  it("reports a job that finished as finished, and remembers that it did", async () => {
    const onFinished = vi.fn();
    const queue = aQueue({ handlers: { [CHECK_DISK]: () => Promise.resolve() }, onFinished });

    await queue.startWorking();

    const id = await queue.enqueue(CHECK_DISK, {});

    await vi.waitFor(async () => {
      expect(await queue.readState(id ?? "")).toBe("completed");
    });
    expect(onFinished).toHaveBeenCalledWith({
      kind: CHECK_DISK,
      jobId: id,
      subject: null,
      reason: null,
      wasStopped: false,
    });
  });

  it("counts a stopped job that threw on its way out as stopped, and does not try it again", async () => {
    const onFinished = vi.fn();
    const gate = aGate();
    const handler = vi.fn(() => gate.passed);
    const queue = aQueue({ handlers: { [TRICKPLAY]: handler }, onFinished });

    await queue.startWorking();

    const id = await queue.enqueue(TRICKPLAY, { libraryId: "films" });

    await vi.waitFor(() => {
      expect(handler).toHaveBeenCalled();
    });
    await expect(queue.cancel(id ?? "")).resolves.toBe(true);

    gate.fail(new Error("The media service rejected /trickplay."));

    await vi.waitFor(async () => {
      expect((await rowOf(id))?.state).toBe("cancelled");
    });
    expect(onFinished).toHaveBeenCalledWith(
      expect.objectContaining({ jobId: id, reason: null, wasStopped: true }),
    );
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it("says a job that ended because it was asked to stop was stopped", async () => {
    const onFinished = vi.fn();
    const gate = aGate();
    const handler = vi.fn(() => gate.passed);
    const queue = aQueue({ handlers: { [SCAN]: handler }, onFinished });

    await queue.startWorking();

    const id = await queue.enqueue(SCAN, { libraryId: "films" });

    await vi.waitFor(() => {
      expect(handler).toHaveBeenCalled();
    });
    await queue.cancel(id ?? "");
    gate.open();

    await vi.waitFor(() => {
      expect(onFinished).toHaveBeenCalledWith(
        expect.objectContaining({ jobId: id, reason: null, wasStopped: true }),
      );
    });
  });

  it("holds a paused job at its next step until it is resumed, alone or with everything", async () => {
    const gate = aGate();
    const seen: (string | null)[] = [];
    let steps = 0;
    const queue: JobQueue = aQueue({
      handlers: {
        [SCAN]: async (jobId) => {
          seen.push(queue.currentJob());
          await gate.passed;
          await queue.untilResumed(jobId);
          steps += 1;
          await queue.untilResumed(jobId);
          steps += 1;
        },
      },
    });

    await queue.startWorking();

    const id = (await queue.enqueue(SCAN, { libraryId: "films" })) ?? "";

    await vi.waitFor(() => {
      expect(seen).toEqual([id]);
    });
    expect(queue.pause(id)).toBe(true);
    expect(queue.listRunning()[0]?.isPaused).toBe(true);
    gate.open();
    await new Promise((resolve) => setTimeout(resolve, 30));
    expect(steps).toBe(0);

    queue.pauseAll();
    expect(queue.resume(id)).toBe(true);
    await new Promise((resolve) => setTimeout(resolve, 30));
    expect(steps).toBe(0);

    queue.resumeAll();
    await vi.waitFor(() => {
      expect(steps).toBe(2);
    });
    expect(queue.currentJob()).toBeNull();
  });

  it("holds again, after a restart, what was paused before it", async () => {
    const kept: JobPauses = { isEverythingPaused: false, jobIds: [] };
    const pauses = {
      read: () => Promise.resolve(kept),
      write: (next: JobPauses) => {
        Object.assign(kept, next);

        return Promise.resolve();
      },
    };
    const id = (await aQueue({ handlers: {} }).enqueue(SCAN, { libraryId: "films" })) ?? "";

    kept.jobIds = [id];

    const queue: JobQueue = aQueue({
      handlers: { [SCAN]: (jobId) => queue.untilResumed(jobId) },
      pauses,
    });

    await queue.startWorking();
    await vi.waitFor(() => {
      expect(queue.isPaused(id)).toBe(true);
    });

    queue.pauseAll();
    expect(queue.isEverythingPaused()).toBe(true);
    expect(kept.isEverythingPaused).toBe(true);

    queue.resumeAll();
    queue.resume(id);
    await vi.waitFor(async () => {
      expect((await rowOf(id))?.state).toBe("completed");
    });
    expect(kept).toEqual({ isEverythingPaused: false, jobIds: [] });
  });

  it("lets a paused job that is cancelled go on to stop", async () => {
    const onFinished = vi.fn();
    const queue: JobQueue = aQueue({
      handlers: {
        [SCAN]: async (jobId) => {
          queue.pause(jobId);
          await queue.untilResumed(jobId);
        },
      },
      onFinished,
    });

    await queue.startWorking();

    const id = await queue.enqueue(SCAN, { libraryId: "films" });

    await vi.waitFor(() => {
      expect(queue.isPaused(id ?? "")).toBe(true);
    });
    await queue.cancel(id ?? "");

    await vi.waitFor(() => {
      expect(onFinished).toHaveBeenCalledWith(
        expect.objectContaining({ jobId: id, wasStopped: true }),
      );
    });
  });

  it("says what a job is about, from the library its payload names or else its subject", async () => {
    const onFinished = vi.fn();
    const handler = vi.fn(() => Promise.resolve());
    const queue = aQueue({
      handlers: { [SCAN]: handler, "server.prepareDownload": () => Promise.resolve() },
      onFinished,
    });

    await queue.startWorking();

    const scan = await queue.enqueue(SCAN, { libraryId: "films", force: true });
    const download = await queue.enqueue("server.prepareDownload", { subject: "Arrival" });

    await vi.waitFor(() => {
      expect(onFinished).toHaveBeenCalledTimes(2);
    });
    expect(handler).toHaveBeenCalledWith(scan, { libraryId: "films", force: true }, { attempt: 1 });
    expect(onFinished).toHaveBeenCalledWith(
      expect.objectContaining({ jobId: scan, subject: "films" }),
    );
    expect(onFinished).toHaveBeenCalledWith(
      expect.objectContaining({ jobId: download, subject: "Arrival" }),
    );
  });

  it("has the run on record before the work that amends it begins", async () => {
    const order: string[] = [];
    const recorded = aGate();
    const handler = vi.fn(() => {
      order.push("handler");

      return Promise.resolve();
    });
    const queue = aQueue({
      handlers: { [CHECK_DISK]: handler },
      onStarted: async () => {
        order.push("started");
        await recorded.passed;
        order.push("recorded");
      },
      onFinished: () => {
        order.push("finished");
      },
    });

    await queue.startWorking();
    await queue.enqueue(CHECK_DISK, {});

    await vi.waitFor(() => {
      expect(order).toEqual(["started"]);
    });
    expect(handler).not.toHaveBeenCalled();

    recorded.open();

    await vi.waitFor(() => {
      expect(order).toEqual(["started", "recorded", "handler", "finished"]);
    });
  });

  it("reports progress as the running job announces it", async () => {
    const onProgress = vi.fn();
    const gate = aGate();
    const queue: JobQueue = aQueue({
      handlers: {
        [CHECK_DISK]: (jobId) => {
          queue.reportProgress(jobId, verbatimMessage("checking"), 1, 2);

          return gate.passed;
        },
      },
      onProgress,
    });

    await queue.startWorking();

    const id = await queue.enqueue(CHECK_DISK, {});

    await vi.waitFor(() => {
      expect(queue.readProgress(id ?? "")).toEqual({
        phase: verbatimMessage("checking"),
        processed: 1,
        total: 2,
        item: null,
      });
    });
    expect(queue.listRunning()).toEqual([expect.objectContaining({ jobId: id, kind: CHECK_DISK })]);
    expect(onProgress).toHaveBeenCalledWith({
      jobId: id,
      phase: verbatimMessage("checking"),
      processed: 1,
      total: 2,
      item: null,
    });

    gate.open();
  });

  it("fails a job that has had every try its kind allows, saying why", async () => {
    const onFinished = vi.fn();
    const handler = vi.fn(() => Promise.reject(new Error("the disk is gone")));
    const queue = aQueue({
      handlers: { [CHECK_DISK]: handler },
      perKind: { [CHECK_DISK]: { retries: 0 } },
      onFinished,
    });

    await queue.startWorking();

    const id = await queue.enqueue(CHECK_DISK, {});

    await vi.waitFor(async () => {
      expect(await rowOf(id)).toMatchObject({ state: "failed", lastError: "the disk is gone" });
    });
    expect(onFinished).toHaveBeenCalledWith(
      expect.objectContaining({
        jobId: id,
        reason: verbatimMessage("the disk is gone"),
        wasStopped: false,
      }),
    );
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it("puts a job that failed back to wait a while, where its kind allows another try", async () => {
    const queue = aQueue({
      handlers: { [CHECK_DISK]: () => Promise.reject(new Error("not yet")) },
    });

    await queue.startWorking();

    const id = await queue.enqueue(CHECK_DISK, {});

    await vi.waitFor(async () => {
      expect(await rowOf(id)).toMatchObject({ state: "queued", attempts: 1, lastError: "not yet" });
    });
    expect((await rowOf(id))?.runAfter.getTime()).toBeGreaterThan(Date.now());
  });

  it("runs nothing until it is told to start, so a handler cannot fire mid-assembly", async () => {
    const handler = vi.fn(() => Promise.resolve());
    const queue = aQueue({ handlers: { [CHECK_DISK]: handler } });

    await queue.enqueue(CHECK_DISK, {});
    await new Promise((resolve) => {
      setTimeout(resolve, 50);
    });

    expect(handler).not.toHaveBeenCalled();

    await queue.startWorking();

    await vi.waitFor(() => {
      expect(handler).toHaveBeenCalled();
    });
  });

  it("holds a job back for a while, for work that has to be asked for again later", async () => {
    const handler = vi.fn(() => Promise.resolve());
    const queue = aQueue({ handlers: { [SCAN]: handler } });

    await queue.startWorking();

    const id = await queue.enqueueAfter(SCAN, { libraryId: "films" }, 30, "films");

    await new Promise((resolve) => {
      setTimeout(resolve, 50);
    });

    expect(handler).not.toHaveBeenCalled();
    expect((await rowOf(id))?.runAfter.getTime()).toBeGreaterThan(Date.now() + 25_000);
  });

  it("keeps one job waiting under a key, and gives the key up once that job starts", async () => {
    const gate = aGate();
    const handler = vi.fn(() => gate.passed);
    const queue = aQueue({ handlers: { [SCAN]: handler } });

    const first = await queue.enqueue(SCAN, { libraryId: "films" }, "films");

    await expect(queue.enqueue(SCAN, { libraryId: "films" }, "films")).resolves.toBeNull();
    await expect(queue.enqueue(SCAN, { libraryId: "shows" }, "shows")).resolves.not.toBeNull();

    await queue.startWorking();

    await vi.waitFor(() => {
      expect(handler).toHaveBeenCalledWith(first, { libraryId: "films" }, { attempt: 1 });
    });
    await expect(queue.enqueue(SCAN, { libraryId: "films" }, "films")).resolves.not.toBeNull();

    gate.open();
  });

  it("runs as many of a kind at once as that kind is set to", async () => {
    const gate = aGate();
    const handler = vi.fn(() => gate.passed);
    const queue = aQueue({
      handlers: { "server.prepareDownload": handler },
      perKind: { "server.prepareDownload": { atOnce: 2 } },
    });

    await queue.startWorking();

    for (const subject of ["Arrival", "Heat", "Alien"]) {
      await queue.enqueue("server.prepareDownload", { subject });
    }

    await vi.waitFor(() => {
      expect(handler).toHaveBeenCalledTimes(2);
    });
    await new Promise((resolve) => {
      setTimeout(resolve, 50);
    });

    expect(handler).toHaveBeenCalledTimes(2);

    gate.open();

    await vi.waitFor(() => {
      expect(handler).toHaveBeenCalledTimes(3);
    });
  });

  it("stops what a library has running, and drops what it has waiting", async () => {
    const gate = aGate();
    const handler = vi.fn(() => gate.passed);
    const queue = aQueue({ handlers: { [SCAN]: handler, [TRICKPLAY]: () => gate.passed } });

    await queue.startWorking();

    const scanning = await queue.enqueue(SCAN, { libraryId: "films" });
    const sheets = await queue.enqueue(TRICKPLAY, { libraryId: "films" });

    await vi.waitFor(() => {
      expect(queue.listRunning()).toHaveLength(2);
    });

    const waiting = await queue.enqueue(SCAN, { libraryId: "films" });
    const elsewhere = await queue.enqueue(SCAN, { libraryId: "shows" });

    await expect(queue.cancelFor("films")).resolves.toBe(3);
    expect(queue.isCancelled(scanning ?? "")).toBe(true);
    expect(queue.isCancelled(sheets ?? "")).toBe(true);
    expect((await rowOf(waiting))?.state).toBe("cancelled");
    expect((await rowOf(elsewhere))?.state).toBe("queued");

    gate.open();
  });

  it("drops a job that is only waiting, and says so only where there was one to drop", async () => {
    const handler = vi.fn(() => Promise.resolve());
    const queue = aQueue({ handlers: { [SCAN]: handler } });
    const id = await queue.enqueue(SCAN, { libraryId: "films" });

    await expect(queue.cancel(id ?? "")).resolves.toBe(true);
    await expect(queue.cancel(id ?? "")).resolves.toBe(false);
    await expect(queue.cancel("nothing-by-that-name")).resolves.toBe(false);
    await expect(queue.readState(id ?? "")).resolves.toBe("failed");

    await queue.startWorking();
    await new Promise((resolve) => {
      setTimeout(resolve, 50);
    });

    expect(handler).not.toHaveBeenCalled();
  });

  it("names the job a library already has going, running or waiting", async () => {
    const gate = aGate();
    const queue = aQueue({
      handlers: { [SCAN]: () => gate.passed, [CHECK_DISK]: () => gate.passed },
    });

    const waiting = await queue.enqueue(SCAN, { libraryId: "shows" }, "shows");

    await expect(queue.liveJob(SCAN, "shows")).resolves.toBe(waiting);

    await queue.startWorking();

    const housekeeping = await queue.enqueue(CHECK_DISK, {});

    await vi.waitFor(() => {
      expect(queue.listRunning()).toHaveLength(2);
    });
    await expect(queue.liveJob(SCAN, "shows")).resolves.toBe(waiting);
    await expect(queue.liveJob(SCAN, "films")).resolves.toBeNull();
    await expect(queue.liveJob(CHECK_DISK)).resolves.toBe(housekeeping);

    gate.open();
  });

  it("counts the jobs about one subject that are waiting or running, and nothing finished", async () => {
    const gate = aGate();
    const queue = aQueue({ handlers: { [SCAN]: () => gate.passed } });

    await queue.enqueue(SCAN, { subject: "plugin:trakt" });
    await queue.enqueue(SCAN, { subject: "plugin:trakt" });
    await queue.enqueue(SCAN, { subject: "plugin:anilist" });

    await expect(queue.countWaiting(SCAN, "plugin:trakt")).resolves.toBe(2);
    await expect(queue.countWaiting(CHECK_DISK, "plugin:trakt")).resolves.toBe(0);

    await queue.startWorking();
    gate.open();

    await vi.waitFor(async () => {
      await expect(queue.countWaiting(SCAN, "plugin:trakt")).resolves.toBe(0);
    });
  });

  it("runs one job per subject at a time where its kind says so, letting other subjects by", async () => {
    const gate = aGate();
    const started: string[] = [];
    const queue = aQueue({
      perKind: { [SCAN]: { atOnce: 3, onePerSubject: true } },
      handlers: {
        [SCAN]: (_jobId, payload) => {
          started.push(JSON.stringify(payload["subject"]));

          return gate.passed;
        },
      },
    });

    await queue.enqueue(SCAN, { subject: "plugin:busy" });
    await queue.enqueue(SCAN, { subject: "plugin:busy" });
    await queue.enqueue(SCAN, { subject: "plugin:busy" });
    await queue.enqueue(SCAN, { subject: "plugin:other" });
    await queue.startWorking();

    await vi.waitFor(() => {
      expect(started.toSorted()).toEqual(['"plugin:busy"', '"plugin:other"']);
    });
    await new Promise((resolve) => {
      setTimeout(resolve, 50);
    });
    expect(started).toHaveLength(2);

    gate.open();

    await vi.waitFor(() => {
      expect(started).toHaveLength(4);
    });
  });

  it("tells a handler which attempt this is", async () => {
    const attempts: number[] = [];
    const queue = aQueue({
      handlers: {
        [CHECK_DISK]: (_jobId, _payload, run) => {
          attempts.push(run.attempt);

          return attempts.length === 1 ? Promise.reject(new Error("once")) : Promise.resolve();
        },
      },
    });

    await queue.startWorking();

    const id = await queue.enqueue(CHECK_DISK, {});

    await vi.waitFor(async () => {
      expect(await rowOf(id)).toMatchObject({ state: "queued", attempts: 1 });
    });
    await db
      .update(queuedJob)
      .set({ runAfter: new Date(0) })
      .where(eq(queuedJob.id, id ?? ""));
    await vi.waitFor(() => {
      expect(attempts).toEqual([1, 2]);
    });
  });

  it("keeps one schedule per key, and forgets it when told to", async () => {
    const queue = aQueue({ handlers: { [CHECK_DISK]: () => Promise.resolve() } });

    await queue.setSchedule(CHECK_DISK, "default", "0 * * * *", "UTC");
    await queue.setSchedule(CHECK_DISK, "default", "*/15 * * * *", "Europe/London");

    await expect(queue.listSchedules()).resolves.toEqual([
      { queueName: CHECK_DISK, key: "default", cron: "*/15 * * * *", timezone: "Europe/London" },
    ]);

    await queue.clearSchedule(CHECK_DISK, "default");

    await expect(queue.listSchedules()).resolves.toEqual([]);
  });

  it("sends the job for a schedule whose moment has come, and moves it on to the next", async () => {
    const handler = vi.fn(() => Promise.resolve());
    const queue = aQueue({ handlers: { [CHECK_DISK]: handler } });

    await db.insert(jobSchedule).values({
      queueName: CHECK_DISK,
      key: "default",
      cron: "*/15 * * * *",
      timezone: "UTC",
      nextRunAt: new Date(Date.now() - 1000),
    });

    await queue.startWorking();

    await vi.waitFor(() => {
      expect(handler).toHaveBeenCalledWith(expect.any(String), {}, { attempt: 1 });
    });

    const [schedule] = await db.select().from(jobSchedule);

    expect(schedule?.nextRunAt.getTime()).toBeGreaterThan(Date.now());
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it("takes up again what the last server left running, unless it had used every try", async () => {
    const handler = vi.fn(() => Promise.resolve());
    const queue = aQueue({ handlers: { [SCAN]: handler } });
    const left = { kind: SCAN, payload: {}, state: "running", runAfter: new Date(0) };

    await db.insert(queuedJob).values([
      { ...left, id: "interrupted", attempts: 1, retryLimit: 2 },
      { ...left, id: "worn-out", attempts: 3, retryLimit: 2 },
    ]);

    await queue.startWorking();

    await vi.waitFor(() => {
      expect(handler).toHaveBeenCalledWith("interrupted", {}, expect.anything());
    });
    expect(handler).not.toHaveBeenCalledWith("worn-out", {}, expect.anything());
    expect((await rowOf("worn-out"))?.state).toBe("failed");
  });

  it("forgets jobs that ended more than a week ago", async () => {
    const queue = aQueue({ handlers: { [SCAN]: () => Promise.resolve() } });
    const ended = {
      kind: SCAN,
      payload: {},
      state: "completed",
      retryLimit: 2,
      runAfter: new Date(0),
    };

    await db.insert(queuedJob).values([
      { ...ended, id: "old", finishedAt: new Date(Date.now() - 8 * 86_400_000) },
      { ...ended, id: "recent", finishedAt: new Date(Date.now() - 86_400_000) },
    ]);

    await queue.startWorking();

    expect(await rowOf("old")).toBeUndefined();
    expect(await rowOf("recent")).toBeDefined();
  });

  it("puts back a job whose server has not been heard from, and leaves one that is still running", async () => {
    const gate = aGate();
    const handler = vi.fn(() => gate.passed);
    const first = aQueue({ handlers: { [SCAN]: handler }, beatEveryMs: 20, leaseMs: 200 });

    await first.startWorking();

    const id = await first.enqueue(SCAN, { libraryId: "films" });

    await vi.waitFor(() => {
      expect(handler).toHaveBeenCalledTimes(1);
    });

    const second = aQueue({ handlers: { [SCAN]: handler }, beatEveryMs: 20, leaseMs: 200 });

    await second.startWorking();
    await new Promise((resolve) => {
      setTimeout(resolve, 400);
    });

    expect(handler).toHaveBeenCalledTimes(1);

    await db.insert(queuedJob).values({
      id: "left-by-a-crash",
      kind: SCAN,
      payload: {},
      state: "running",
      attempts: 1,
      retryLimit: 2,
      runAfter: new Date(0),
      claimedBy: "a server that crashed",
      heardFromAt: new Date(Date.now() - 1000),
    });

    await vi.waitFor(() => {
      expect(handler).toHaveBeenCalledWith("left-by-a-crash", {}, { attempt: 2 });
    });
    expect(await rowOf(id)).toMatchObject({ state: "running", attempts: 1 });

    gate.open();
  });

  it("stops a job another server has taken over, without writing over how it stands", async () => {
    const gate = aGate();
    const queue = aQueue({ handlers: { [SCAN]: () => gate.passed }, beatEveryMs: 20 });

    await queue.startWorking();

    const id = (await queue.enqueue(SCAN, { libraryId: "films" })) ?? "";

    await vi.waitFor(() => {
      expect(queue.listRunning()).toHaveLength(1);
    });
    await db
      .update(queuedJob)
      .set({ claimedBy: "another server", heardFromAt: new Date() })
      .where(eq(queuedJob.id, id));
    await vi.waitFor(() => {
      expect(queue.isCancelled(id)).toBe(true);
    });

    gate.open();

    await vi.waitFor(() => {
      expect(queue.listRunning()).toHaveLength(0);
    });
    expect(await rowOf(id)).toMatchObject({ state: "running", claimedBy: "another server" });
  });

  it("saves how a job ended once the database answers again, without running it twice", async () => {
    let refusals = 0;
    const handler = vi.fn(() => {
      refusals = 2;

      return Promise.resolve();
    });
    const onFinished = vi.fn();
    const onProblem = vi.fn();
    const reallyUpdate = db.update.bind(db);
    const update = vi.spyOn(db, "update");
    const queue = aQueue({ handlers: { [CHECK_DISK]: handler }, onFinished, onProblem });

    await queue.startWorking();
    update.mockImplementation((table) => {
      if (refusals > 0) {
        refusals -= 1;

        throw new Error("the connection was lost");
      }

      return reallyUpdate(table);
    });

    const id = await queue.enqueue(CHECK_DISK, {});

    await vi.waitFor(
      async () => {
        expect(await rowOf(id)).toMatchObject({ state: "completed" });
      },
      { timeout: 5000 },
    );
    update.mockRestore();

    expect(handler).toHaveBeenCalledTimes(1);
    expect(onFinished).toHaveBeenCalledTimes(1);
    expect(onFinished).toHaveBeenCalledWith(expect.objectContaining({ reason: null }));
    expect(onProblem).toHaveBeenCalledWith("the connection was lost");
  });

  it("goes on without a stopped job that never ends, and hears nothing more from it", async () => {
    const gate = aGate();
    const finished: string[] = [];
    const onProgress = vi.fn();
    const queue = aQueue({
      handlers: {
        [SCAN]: (_, payload) =>
          payload["libraryId"] === "films" ? gate.passed : Promise.resolve(),
      },
      givesUpAfterMs: 50,
      onFinished: ({ jobId }) => {
        finished.push(jobId);
      },
      onProgress,
    });

    await queue.startWorking();

    const hung = (await queue.enqueue(SCAN, { libraryId: "films" })) ?? "";

    await vi.waitFor(() => {
      expect(queue.listRunning()).toHaveLength(1);
    });

    const next = await queue.enqueue(SCAN, { libraryId: "shows" });

    await queue.cancel(hung);

    await vi.waitFor(async () => {
      expect(await rowOf(next)).toMatchObject({ state: "completed" });
    });
    expect(await rowOf(hung)).toMatchObject({ state: "cancelled" });
    expect(queue.isCancelled(hung)).toBe(true);

    queue.reportProgress(hung, verbatimMessage("still going"), 1, 2);

    expect(onProgress).not.toHaveBeenCalled();

    gate.open();

    await vi.waitFor(() => {
      expect(queue.isCancelled(hung)).toBe(false);
    });
    expect(finished.filter((jobId) => jobId === hung)).toHaveLength(1);
  });

  it("gives back what it is running when the server stops, without using up a try", async () => {
    const queue = aQueue({
      handlers: {
        [SCAN]: () => new Promise(() => undefined),
        [TRICKPLAY]: () => new Promise(() => undefined),
      },
      perKind: { [TRICKPLAY]: { retries: 0 } },
    });

    await queue.startWorking();

    const scan = await queue.enqueue(SCAN, { libraryId: "films" });
    const once = await queue.enqueue(TRICKPLAY, { libraryId: "films" });

    await vi.waitFor(() => {
      expect(queue.listRunning()).toHaveLength(2);
    });
    await queue.stop();

    expect(await rowOf(scan)).toMatchObject({ state: "queued", attempts: 0, claimedBy: null });
    expect(await rowOf(once)).toMatchObject({ state: "failed", lastError: "The server stopped." });
  });

  it("gives back a job that fails because the server is stopping", async () => {
    const gate = aGate();
    const onFinished = vi.fn();
    const queue = aQueue({ handlers: { [SCAN]: () => gate.passed }, onFinished });

    await queue.startWorking();

    const id = await queue.enqueue(SCAN, { libraryId: "films" });

    await vi.waitFor(() => {
      expect(queue.listRunning()).toHaveLength(1);
    });

    const stopped = queue.stop();

    gate.fail(new Error("the media service went away"));
    await stopped;

    expect(await rowOf(id)).toMatchObject({ state: "queued", attempts: 0 });
    expect(onFinished).not.toHaveBeenCalled();
  });

  it("looks for work with one read while there is none, however many kinds there are", async () => {
    const claims = vi.spyOn(db, "transaction");
    const queue = aQueue({
      handlers: Object.fromEntries(
        Array.from({ length: 50 }, (_, at) => [`kind.${at.toString()}`, () => Promise.resolve()]),
      ),
    });

    await queue.startWorking();
    await new Promise((resolve) => {
      setTimeout(resolve, 100);
    });

    expect(claims).not.toHaveBeenCalled();
    claims.mockRestore();
  });

  it("stops a failed job that is asked to stop while how it ended is still being saved", async () => {
    let isDown = false;
    const handler = vi.fn(() => {
      isDown = true;

      return Promise.reject(new Error("the disk is gone"));
    });
    const onProblem = vi.fn();
    const reallyUpdate = db.update.bind(db);
    const update = vi.spyOn(db, "update").mockImplementation((table) => {
      if (isDown) {
        throw new Error("the connection was lost");
      }

      return reallyUpdate(table);
    });
    const queue = aQueue({ handlers: { [CHECK_DISK]: handler }, givesUpAfterMs: 10, onProblem });

    await queue.startWorking();

    const id = (await queue.enqueue(CHECK_DISK, {})) ?? "";

    await vi.waitFor(() => {
      expect(onProblem).toHaveBeenCalledWith("the connection was lost");
    });
    await expect(queue.cancel(id)).resolves.toBe(true);
    await new Promise((resolve) => {
      setTimeout(resolve, 30);
    });

    isDown = false;

    await vi.waitFor(async () => {
      expect(await rowOf(id)).toMatchObject({ state: "cancelled" });
    });
    await vi.waitFor(() => {
      expect(queue.isCancelled(id)).toBe(false);
    });
    update.mockRestore();

    expect(handler).toHaveBeenCalledTimes(1);
  });

  it.each(["before", "after"])(
    "gives back a job whose claim lands %s the server stops waiting, though it is never tried twice",
    async (when) => {
      const gate = aGate();
      const handler = vi.fn(() => Promise.resolve());
      const reallyClaim = db.transaction.bind(db);
      const queue = aQueue({
        handlers: { [CHECK_DISK]: handler },
        perKind: { [CHECK_DISK]: { retries: 0 } },
      });

      await queue.startWorking();

      const claim = vi.spyOn(db, "transaction").mockImplementation(async (work) => {
        const claimed = await reallyClaim(work);

        await gate.passed;

        return claimed;
      });
      const id = await queue.enqueue(CHECK_DISK, {});

      await vi.waitFor(async () => {
        expect(await rowOf(id)).toMatchObject({ state: "running" });
      });

      const stopped = queue.stop();

      if (when === "before") {
        gate.open();
      }

      await stopped;
      gate.open();
      claim.mockRestore();

      expect(await rowOf(id)).toMatchObject({ state: "queued", attempts: 0 });
      expect(handler).not.toHaveBeenCalled();
    },
  );

  it.each([
    { fate: "is waiting to be tried again", retries: 2, isTakenUp: false },
    { fate: "has failed for good", retries: 0, isTakenUp: false },
    { fate: "has been taken up by another server", retries: 2, isTakenUp: true },
  ])(
    "stops a failed job asked to stop as its failure is written, though by then it $fate",
    async ({ retries, isTakenUp }) => {
      const written = aGate();
      const answered = aGate();
      const queue = aQueue({
        handlers: { [CHECK_DISK]: () => Promise.reject(new Error("the disk is gone")) },
        perKind: { [CHECK_DISK]: { retries } },
        onFinished: () => {
          const reallyUpdate = db.update.bind(db);
          const update = vi.spyOn(db, "update").mockImplementationOnce((table) => {
            const builder = reallyUpdate(table);
            const reallySet = builder.set.bind(builder);

            vi.spyOn(builder, "set").mockImplementation((values) => {
              const setting = reallySet(values);
              const reallyWhere = setting.where.bind(setting);

              vi.spyOn(setting, "where").mockImplementation((condition) => {
                const writing = reallyWhere(condition);
                const reallyThen = writing.then.bind(writing);

                vi.spyOn(writing, "then").mockImplementation((resolve, reject) =>
                  reallyThen(async (result) => {
                    written.open();
                    await answered.passed;

                    return result;
                  }).then(resolve, reject),
                );

                return writing;
              });

              return setting;
            });
            update.mockRestore();

            return builder;
          });
        },
      });

      await queue.startWorking();

      const id = (await queue.enqueue(CHECK_DISK, {})) ?? "";

      await written.passed;
      await expect(queue.cancel(id)).resolves.toBe(true);

      if (isTakenUp) {
        await db
          .update(queuedJob)
          .set({ state: "running", claimedBy: "another server", heardFromAt: new Date() })
          .where(eq(queuedJob.id, id));
      }

      answered.open();

      await vi.waitFor(async () => {
        expect(await rowOf(id)).toMatchObject({ state: "cancelled" });
      });
    },
  );
});
