import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { LogLine } from "@ValenceScreens/components/ObservabilityPage/components/LogExplorer/components/LogLine/LogLine";
import type { LogLineProps } from "@ValenceScreens/components/ObservabilityPage/components/LogExplorer/components/LogLine/LogLine.types";
import type { LogRecord } from "@ValenceContracts/schemas/Log";

const RECORD: LogRecord = {
  id: "one",
  atMs: new Date(2026, 8, 21, 14, 3, 9).getTime(),
  level: "error",
  source: "scanner",
  message: "Could not read /films/a.mkv",
  detail: "at readFile()",
  count: 40,
  context: {
    jobId: "job-abcdef123",
    jobKind: "library.scan",
    libraryId: "lib-1",
    mediaId: null,
    sessionId: null,
    requestId: null,
  },
};

const draw = (over: Partial<LogLineProps> = {}) => {
  const handlers = {
    onToggle: vi.fn(),
    onFilter: vi.fn(),
    onOpen: vi.fn(),
    onCopy: vi.fn(),
    onTrace: vi.fn(),
    describeKind: (kind: string) => (kind === "library.scan" ? "Scan for changes" : kind),
  };

  render(
    <ul>
      <LogLine
        record={RECORD}
        isExpanded={false}
        isWrapped={false}
        hasTime
        {...handlers}
        {...over}
      />
    </ul>,
  );

  return handlers;
};

const openMenu = async () => {
  await userEvent.click(screen.getByRole("button", { name: "Actions for this line" }));
};

describe("LogLine", () => {
  it("opens and closes when pressed, saying whether it is open", async () => {
    const { onToggle } = draw();
    const line = screen.getByRole("button", { name: /Could not read/ });

    expect(line).toHaveAttribute("aria-expanded", "false");

    await userEvent.click(line);

    expect(onToggle).toHaveBeenCalled();
  });

  it("narrows the log to an identifier pressed in the open line", async () => {
    const { onFilter } = draw({ isExpanded: true });

    await userEvent.click(screen.getByRole("button", { name: /Filter log by Library lib-1/ }));

    expect(onFilter).toHaveBeenCalledWith("library:lib-1");
  });

  it("opens the record in full from its menu", async () => {
    const { onOpen } = draw();

    await openMenu();
    await userEvent.click(await screen.findByRole("menuitem", { name: "Show log details" }));

    expect(onOpen).toHaveBeenCalled();
  });

  it("copies the line from its menu", async () => {
    const { onCopy } = draw();

    await openMenu();
    await userEvent.click(await screen.findByRole("menuitem", { name: "Copy log line" }));

    expect(onCopy).toHaveBeenCalled();
  });

  it("narrows the log to its level, its source and each identifier it carries from its menu", async () => {
    const { onFilter } = draw();

    await openMenu();

    expect(await screen.findByRole("menuitem", { name: "Only error lines" })).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "Only scanner" })).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "Job job-abcd…" })).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "Job type Scan for changes" })).toBeInTheDocument();
    expect(screen.queryByRole("menuitem", { name: /Media/ })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("menuitem", { name: "Only scanner" }));

    expect(onFilter).toHaveBeenCalledWith("source:scanner");
  });

  it("offers no trace for a line that belongs to no job", async () => {
    draw({ record: { ...RECORD, context: { ...RECORD.context, jobId: null } } });

    await openMenu();
    await screen.findByRole("menuitem", { name: "Copy log line" });

    expect(screen.queryByRole("menuitem", { name: "Trace this job" })).not.toBeInTheDocument();
  });
});
