import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MatchCompare } from "@ValenceScreens/components/AdminArea/components/FixMatchDialog/components/MatchCompare/MatchCompare";
import type { MatchPreview } from "@ValenceContracts/schemas/TitleEdit";

const PREVIEW: MatchPreview = {
  kind: "film",
  posterUrl: null,
  backdropUrl: null,
  rows: [
    { field: "title", current: { value: "Old", source: "catalogue" }, next: "New" },
    { field: "tagline", current: { value: "Mine", source: "locked" }, next: "Theirs" },
    { field: "genres", current: { value: ["Drama"], source: "catalogue" }, next: ["Drama"] },
  ],
};

describe("MatchCompare", () => {
  it("says when nothing but the match would change", () => {
    render(
      <MatchCompare
        mediaId="a"
        preview={{ ...PREVIEW, rows: PREVIEW.rows.slice(2) }}
        taken={new Set()}
        onTake={vi.fn()}
      />,
    );

    expect(screen.getByText("Nothing would change but the match.")).toBeInTheDocument();
  });
});
