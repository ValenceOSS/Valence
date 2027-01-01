import { describe, expect, it } from "vitest";
import { createDatabase } from "@ValenceServer/db/createDatabase";
import { logRecord } from "@ValenceServer/db/Schema";
import { buildLogFacetQuery } from "@ValenceServer/logging/buildLogFacetQuery";
import type { LogFilters } from "@ValenceServer/logging/logFilterFor";

const NOWHERE = "postgres://nobody@localhost:1/none";

const NONE: LogFilters = {
  levels: [],
  sources: [],
  search: "",
  sinceMs: null,
  untilMs: null,
  jobId: null,
  jobKinds: [],
  libraryId: null,
  mediaId: null,
  sessionId: null,
  requestId: null,
};

const queryFor = (
  filters: Partial<LogFilters>,
  field: typeof logRecord.source | typeof logRecord.jobKind = logRecord.source,
) => {
  const { db } = createDatabase(NOWHERE);

  return buildLogFacetQuery(db, { ...NONE, ...filters }, field).toSQL();
};

describe("buildLogFacetQuery", () => {
  it("keeps to the ten most common", () => {
    expect(queryFor({}).params).toContain(10);
  });

  it("counts only what the filters let through", () => {
    expect(queryFor({ levels: ["error"] }).sql).toContain('"level" in');
  });
});
