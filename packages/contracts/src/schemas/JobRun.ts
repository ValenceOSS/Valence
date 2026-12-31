import { z } from "zod";
import { MessageSchema } from "@ValenceI18n/MessageSchema";

const JOB_RUN_STATUSES = ["queued", "running", "completed", "failed", "stopped"] as const;

const JOB_RUN_FILTERS = [
  "queued",
  "running",
  "completed",
  "withIssues",
  "failed",
  "stopped",
] as const;

const JOB_RUN_KEPT_FOR_DAYS = 30;

const JOB_RUN_SORTS = ["newest", "oldest", "longest"] as const;

const JOB_RUN_NO_SUBJECT = "server";

const JobRunStatusSchema = z.enum(JOB_RUN_STATUSES);

const JobRunFilterSchema = z.enum(JOB_RUN_FILTERS);

const JobRunSortSchema = z.enum(JOB_RUN_SORTS);

const JobRunProgressSchema = z.object({
  phase: MessageSchema,
  processed: z.number().int().nonnegative(),
  total: z.number().int().nonnegative(),
});

const JobRunRecordSchema = z.object({
  id: z.string(),
  kind: z.string(),
  status: JobRunStatusSchema,
  subject: z.string().nullable(),
  startedAtMs: z.number().int().nonnegative().nullable(),
  finishedAtMs: z.number().int().nonnegative().nullable(),
  progress: JobRunProgressSchema.nullable(),
  isPaused: z.boolean().optional(),
  errorMessage: MessageSchema.nullable(),
  issueCount: z.number().int().nonnegative().optional(),
  createdAtMs: z.number().int().nonnegative(),
});

const JobRunIssueSchema = z.object({
  id: z.string(),
  jobRunId: z.string(),
  path: z.string(),
  reason: MessageSchema,
  atMs: z.number().int().nonnegative(),
});

const JobRunPageSchema = z.object({
  records: z.array(JobRunRecordSchema),
  total: z.number().int().nonnegative(),
});

const JobRunQuerySchema = z.object({
  kind: z.string().nullable().default(null),
  status: JobRunStatusSchema.nullable().default(null),
  subject: z.string().nullable().default(null),
  search: z.string().default(""),
  sinceMs: z.number().int().nonnegative().nullable().default(null),
  untilMs: z.number().int().nonnegative().nullable().default(null),
  sort: JobRunSortSchema.default("newest"),
  offset: z.number().int().nonnegative().default(0),
  limit: z.number().int().positive().max(1000).default(200),
  runningFirst: z.boolean().default(false),
  hidesRoutine: z.boolean().default(false),
  hasIssues: z.boolean().nullable().default(null),
});

const JobKindStatsSchema = z.object({
  kind: z.string(),
  runs: z.number().int().nonnegative(),
  completed: z.number().int().nonnegative(),
  failed: z.number().int().nonnegative(),
  running: z.number().int().nonnegative(),
  medianMs: z.number().nonnegative().nullable(),
  slowestMs: z.number().nonnegative().nullable(),
  lastAtMs: z.number().int().nonnegative().nullable(),
});

const JobStatsSchema = z.object({
  sinceMs: z.number().int().nonnegative(),
  kinds: z.array(JobKindStatsSchema),
});

const JobStartedEventSchema = z.object({
  event: z.literal("started"),
  kind: z.string(),
  jobId: z.string(),
  subject: z.string().nullable(),
});

const JobProgressEventSchema = z.object({
  event: z.literal("progress"),
  jobId: z.string(),
  phase: MessageSchema,
  processed: z.number().int().nonnegative(),
  total: z.number().int().nonnegative(),
  item: z.string().nullable().default(null),
});

const JobCompletedEventSchema = z.object({
  event: z.literal("completed"),
  kind: z.string(),
  label: MessageSchema,
  jobId: z.string(),
  subject: z.string().nullable(),
  subjectName: z.string().nullable(),
});

const JobStoppedEventSchema = z.object({
  event: z.literal("stopped"),
  kind: z.string(),
  label: MessageSchema,
  jobId: z.string(),
  subject: z.string().nullable(),
  subjectName: z.string().nullable(),
});

const JobFailedEventSchema = z.object({
  event: z.literal("failed"),
  kind: z.string(),
  label: MessageSchema,
  jobId: z.string(),
  subject: z.string().nullable(),
  subjectName: z.string().nullable(),
  reason: MessageSchema,
});

const JobEventSchema = z.discriminatedUnion("event", [
  JobStartedEventSchema,
  JobProgressEventSchema,
  JobCompletedEventSchema,
  JobFailedEventSchema,
  JobStoppedEventSchema,
]);

type JobRunStatus = z.infer<typeof JobRunStatusSchema>;
type JobRunFilter = z.infer<typeof JobRunFilterSchema>;
type JobRunProgress = z.infer<typeof JobRunProgressSchema>;
type JobRunRecord = z.infer<typeof JobRunRecordSchema>;
type JobRunIssue = z.infer<typeof JobRunIssueSchema>;
type JobRunPage = z.infer<typeof JobRunPageSchema>;
type JobRunQuery = z.infer<typeof JobRunQuerySchema>;
type JobRunSort = z.infer<typeof JobRunSortSchema>;
type JobKindStats = z.infer<typeof JobKindStatsSchema>;
type JobStats = z.infer<typeof JobStatsSchema>;
type JobEvent = z.infer<typeof JobEventSchema>;

export type {
  JobRunStatus,
  JobRunFilter,
  JobRunProgress,
  JobRunRecord,
  JobRunIssue,
  JobRunPage,
  JobRunQuery,
  JobRunSort,
  JobKindStats,
  JobStats,
  JobEvent,
};

export {
  JOB_RUN_NO_SUBJECT,
  JOB_RUN_STATUSES,
  JOB_RUN_FILTERS,
  JOB_RUN_SORTS,
  JOB_RUN_KEPT_FOR_DAYS,
  JobRunStatusSchema,
  JobRunFilterSchema,
  JobRunSortSchema,
  JobRunProgressSchema,
  JobRunRecordSchema,
  JobRunIssueSchema,
  JobRunPageSchema,
  JobRunQuerySchema,
  JobKindStatsSchema,
  JobStatsSchema,
  JobEventSchema,
};
