import { describe, expect, it } from "vitest";
import {
  DEFAULT_LEVELS,
  LOG_LEVELS,
  LogHistogramQuerySchema,
  LogQuerySchema,
  forgottenAfterMs,
  isAtLeast,
  keptForDays,
  sameEventKey,
} from "@ValenceContracts/schemas/Log";
import type { LogContext } from "@ValenceContracts/schemas/Log";

const noContext: LogContext = {
  jobId: null,
  jobKind: null,
  libraryId: null,
  mediaId: null,
  sessionId: null,
  requestId: null,
};

describe("isAtLeast", () => {
  it("lets a record through at exactly the floor", () => {
    expect(isAtLeast("warn", "warn")).toBe(true);
  });

  it("lets a more serious record through", () => {
    expect(isAtLeast("error", "warn")).toBe(true);
  });

  it("keeps a less serious record out", () => {
    expect(isAtLeast("info", "warn")).toBe(false);
  });
});

describe("keptForDays", () => {
  it("keeps everything for at least a day, so a log is never gone by morning", () => {
    for (const level of LOG_LEVELS) {
      expect(keptForDays(level)).toBeGreaterThanOrEqual(1);
    }
  });
});

describe("forgottenAfterMs", () => {
  it("forgets an info record before an error written at the same moment", () => {
    expect(forgottenAfterMs("info", 1000)).toBeLessThan(forgottenAfterMs("error", 1000));
  });
});

describe("sameEventKey", () => {
  it("treats the same message from the same place as one event repeating", () => {
    const one = sameEventKey({
      level: "error",
      source: "scanner",
      message: "unreadable",
      context: noContext,
    });
    const two = sameEventKey({
      level: "error",
      source: "scanner",
      message: "unreadable",
      context: noContext,
    });

    expect(one).toBe(two);
  });

  it("treats the same message about two files as two events", () => {
    const one = sameEventKey({
      level: "error",
      source: "scanner",
      message: "unreadable",
      context: { ...noContext, mediaId: "one" },
    });
    const two = sameEventKey({
      level: "error",
      source: "scanner",
      message: "unreadable",
      context: { ...noContext, mediaId: "two" },
    });

    expect(one).not.toBe(two);
  });

  it("treats the same message at two levels as two events", () => {
    const one = sameEventKey({
      level: "warn",
      source: "scanner",
      message: "slow",
      context: noContext,
    });
    const two = sameEventKey({
      level: "error",
      source: "scanner",
      message: "slow",
      context: noContext,
    });

    expect(one).not.toBe(two);
  });

  it("makes a key Postgres will accept, which refuses a null byte in text", () => {
    const key = sameEventKey({
      level: "error",
      source: "scanner",
      message: "unreadable",
      context: { ...noContext, jobId: "job-1" },
    });

    expect([...key].some((letter) => letter.codePointAt(0) === 0)).toBe(false);
  });

  it("separates the parts, so two different records cannot share one key", () => {
    const one = sameEventKey({
      level: "error",
      source: "scanner",
      message: "a",
      context: { ...noContext, jobId: "b" },
    });
    const two = sameEventKey({
      level: "error",
      source: "scanner",
      message: "ab",
      context: noContext,
    });

    expect(one).not.toBe(two);
  });

  it("keeps two runs of the same job apart", () => {
    const one = sameEventKey({
      level: "error",
      source: "jobs",
      message: "failed",
      context: { ...noContext, jobId: "first" },
    });
    const two = sameEventKey({
      level: "error",
      source: "jobs",
      message: "failed",
      context: { ...noContext, jobId: "second" },
    });

    expect(one).not.toBe(two);
  });
});

describe("LogQuerySchema", () => {
  it("shows warnings and errors when nothing is asked for", () => {
    expect(LogQuerySchema.parse({}).levels).toStrictEqual([...DEFAULT_LEVELS]);
  });

  it("refuses a limit big enough to be a denial of service", () => {
    expect(LogQuerySchema.safeParse({ limit: 100000 }).success).toBe(false);
  });
});

describe("LogQuerySchema narrowing, ordering and paging", () => {
  it("starts at the newest and the first page, narrowed by nothing but the levels", () => {
    expect(LogQuerySchema.parse({})).toMatchObject({
      sort: "newest",
      offset: 0,
      jobKinds: [],
      libraryId: null,
      mediaId: null,
      sessionId: null,
      requestId: null,
    });
  });
});

describe("LogHistogramQuerySchema", () => {
  it("draws forty-eight bars unless told otherwise", () => {
    expect(LogHistogramQuerySchema.parse({}).buckets).toBe(48);
  });

  it("has no order or page of its own, since a graph has neither", () => {
    const parsed = LogHistogramQuerySchema.parse({ sort: "oldest", offset: 5, limit: 10 });

    expect(parsed).not.toHaveProperty("sort");
    expect(parsed).not.toHaveProperty("offset");
    expect(parsed).not.toHaveProperty("limit");
  });

  it("refuses fewer than two bars, and more than there is room for", () => {
    expect(LogHistogramQuerySchema.safeParse({ buckets: 1 }).success).toBe(false);
    expect(LogHistogramQuerySchema.safeParse({ buckets: 201 }).success).toBe(false);
  });
});
