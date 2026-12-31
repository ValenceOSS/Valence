import { describe, expect, it } from "vitest";
import { logsAsText } from "@ValenceClient/admin/logsAsText";
import type { LogRecord } from "@ValenceContracts/schemas/Log";

const aRecord = (over?: Partial<LogRecord>): LogRecord => ({
  id: "one",
  atMs: 1000,
  level: "error",
  source: "scanner",
  message: "could not read the file",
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
  ...over,
});

describe("logsAsText", () => {
  it("warns about the file paths it is about to hand over", () => {
    expect(logsAsText([aRecord()]).toLowerCase()).toContain("paths");
  });

  it("puts the warning before anything else, where it will be read", () => {
    const text = logsAsText([aRecord()]);

    expect(text.indexOf("#")).toBeLessThan(text.indexOf("could not read"));
  });

  it("reads oldest first, which is the order a story happens in", () => {
    const text = logsAsText([
      aRecord({ id: "b", atMs: 2000, message: "second" }),
      aRecord({ id: "a", atMs: 1000, message: "first" }),
    ]);

    expect(text.indexOf("first")).toBeLessThan(text.indexOf("second"));
  });
});
