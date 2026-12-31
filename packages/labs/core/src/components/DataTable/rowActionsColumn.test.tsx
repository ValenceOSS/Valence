import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DataTable } from "@ValenceLabs/core/components/DataTable/DataTable";
import { rowActionsColumn } from "@ValenceLabs/core/components/DataTable/rowActionsColumn";

describe("rowActionsColumn", () => {
  it("names its button by the row, or as it is told", () => {
    const rows = [{ title: "Heat" }];
    const { unmount } = render(
      <DataTable
        label="Films"
        columns={[
          rowActionsColumn<{ title: string }>(
            (r) => r.title,
            () => "Menu",
          ),
        ]}
        rows={rows}
      />,
    );
    expect(screen.getByRole("button", { name: "Actions for Heat" })).toBeInTheDocument();
    unmount();
    render(
      <DataTable
        label="Films"
        columns={[
          rowActionsColumn<{ title: string }>(
            (r) => r.title,
            () => "Menu",
            (r) => `More for ${r.title}`,
          ),
        ]}
        rows={rows}
      />,
    );
    expect(screen.getByRole("button", { name: "More for Heat" })).toBeInTheDocument();
  });
});
