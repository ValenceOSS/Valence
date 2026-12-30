import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DataTable } from "./DataTable";
import { rowActionsColumn } from "./rowActionsColumn";

describe("rowActionsColumn", () => {
  it("is a fixed last column that cannot be sorted, hidden or resized", () => {
    const column = rowActionsColumn<{ title: string }>(
      (r) => r.title,
      () => null,
    );
    expect(column).toMatchObject({
      id: "actions",
      enableSorting: false,
      enableHiding: false,
      enableResizing: false,
    });
  });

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
