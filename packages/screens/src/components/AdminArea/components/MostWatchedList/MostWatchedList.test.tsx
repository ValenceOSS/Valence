import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MostWatchedList } from "@ValenceScreens/components/AdminArea/components/MostWatchedList/MostWatchedList";

describe("MostWatchedList", () => {
  it("says when nothing was watched", () => {
    render(<MostWatchedList titles={[]} />);

    expect(screen.getByText("Nothing was watched in this range.")).toBeInTheDocument();
  });
});
