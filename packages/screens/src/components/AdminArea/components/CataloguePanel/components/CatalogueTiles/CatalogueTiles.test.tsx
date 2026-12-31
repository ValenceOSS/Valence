import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CatalogueTiles } from "@ValenceScreens/components/AdminArea/components/CataloguePanel/components/CatalogueTiles/CatalogueTiles";

const COUNTS = {
  library: 4,
  downloading: 1,
  queued: 0,
  missing: 0,
  toApprove: 2,
  failed: 0,
  gone: 0,
  notFollowed: 3,
};

describe("CatalogueTiles", () => {
  it("shows every status something stands at, with its count, and everything", () => {
    render(<CatalogueTiles counts={COUNTS} total={10} value="all" onChange={vi.fn()} />);

    expect(screen.getByRole("tab", { name: /Everything\s*10/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByRole("tab", { name: /To approve\s*2/ })).toHaveAttribute(
      "aria-selected",
      "false",
    );
    expect(screen.queryByRole("tab", { name: /Failed/ })).not.toBeInTheDocument();
  });

  it("keeps the status chosen even once nothing stands at it", () => {
    render(<CatalogueTiles counts={COUNTS} total={10} value="failed" onChange={vi.fn()} />);

    expect(screen.getByRole("tab", { name: /Failed\s*0/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });
});
