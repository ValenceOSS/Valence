import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { LogDetailDialog } from "@ValenceScreens/components/ObservabilityPage/components/LogDetailDialog/LogDetailDialog";
import type { LogRecord } from "@ValenceContracts/schemas/Log";

const RECORD: LogRecord = {
  id: "one",
  atMs: new Date(2026, 8, 21, 14, 3, 9).getTime(),
  level: "error",
  source: "scanner",
  message: "Could not read /films/a.mkv",
  detail: "at readFile()",
  count: 3,
  context: {
    jobId: "job-1",
    jobKind: null,
    libraryId: "lib-1",
    mediaId: null,
    sessionId: null,
    requestId: null,
  },
};

describe("LogDetailDialog", () => {
  it("turns a job’s id into a way to follow it, where somebody is listening", async () => {
    const onOpenJob = vi.fn();

    render(<LogDetailDialog record={RECORD} isOpen onClose={vi.fn()} onOpenJob={onOpenJob} />);
    await userEvent.click(screen.getByRole("button", { name: "job-1" }));

    expect(onOpenJob).toHaveBeenCalledWith("job-1");
  });
});
