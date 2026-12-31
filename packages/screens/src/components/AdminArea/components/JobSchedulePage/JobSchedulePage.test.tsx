import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { JobSchedulePage } from "@ValenceScreens/components/AdminArea/components/JobSchedulePage/JobSchedulePage";
import type { JobTrigger } from "@ValenceClient/admin/fetchAdmin";

const NIGHTLY: JobTrigger = {
  id: "trigger-1",
  trigger: { kind: "daily", hour: 3, minute: 0 },
};

const ON_STARTUP: JobTrigger = { id: "trigger-2", trigger: { kind: "startup" } };

const build = (props: Partial<Parameters<typeof JobSchedulePage>[0]> = {}) => (
  <JobSchedulePage triggers={[]} onAdd={vi.fn()} onRemove={vi.fn()} {...props} />
);

describe("JobSchedulePage", () => {
  it("says the job only runs when pressed while it has no triggers", () => {
    render(build());

    expect(
      screen.getByText("No triggers. This job only runs when you select Run."),
    ).toBeInTheDocument();
  });

  it("lists every trigger in words rather than in its stored shape", () => {
    render(build({ triggers: [NIGHTLY, ON_STARTUP] }));

    expect(screen.getByText("Daily at 03:00")).toBeInTheDocument();
    expect(screen.getByText("On application startup")).toBeInTheDocument();
    expect(screen.queryByText("No triggers. This job only runs when you select Run.")).toBeNull();
  });
});
