import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { LogRecord } from "@ValenceContracts/schemas/Log";
import { LogConsole } from "@ValenceScreens/components/ObservabilityPage/components/LogExplorer/components/LogConsole/LogConsole";

const aRecord = (change: Partial<LogRecord> = {}): LogRecord => ({
  id: "one",
  atMs: new Date(2026, 8, 21, 14, 3, 9).getTime(),
  level: "info",
  source: "scanner",
  message: "Scanned the films",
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
  ...change,
});

describe("LogConsole", () => {
  it("marks every line of a warning and an error, and nothing else", () => {
    const { container } = render(
      <LogConsole
        records={[
          aRecord({ id: "i", message: "fine" }),
          aRecord({ id: "w", level: "warn", message: "slow\nstill slow" }),
          aRecord({ id: "e", level: "error", message: "broke" }),
        ]}
        isWrapped={false}
      />,
    );

    expect(container.querySelectorAll("[data-marked]")).toHaveLength(3);
  });
});
