import type { LogRecord } from '@ValenceContracts/schemas/Log';
import { SHOWCASE_LOG_LINES } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/SHOWCASE_LOG_LINES';

/**
 * The landing's still server's log, its lines a few minutes apart and the latest a moment ago.
 *
 * @param nowMs - The moment the log is read.
 * @returns The page of the log.
 */
const showcaseLogsAt = (nowMs: number): { records: LogRecord[]; total: number } => ({
  records: SHOWCASE_LOG_LINES.map((line, at) => ({
    id: `showcase-${at.toString()}`,
    atMs: Math.round(nowMs - (at * 7 + 1) * 60_000),
    level: line.level,
    source: line.source,
    message: line.message,
    detail: null,
    count: 1,
    context: {
      jobId: null,
      jobKind: null,
      libraryId: null,
      mediaId: null,
      sessionId: null,
      requestId: null,
    },
  })),
  total: SHOWCASE_LOG_LINES.length,
});

export { showcaseLogsAt };
