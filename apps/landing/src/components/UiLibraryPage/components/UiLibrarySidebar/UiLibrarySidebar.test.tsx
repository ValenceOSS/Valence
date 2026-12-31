import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { renderWithRoutes } from "@ValenceLanding/testing/renderWithRoutes";
import { UiLibrarySidebar } from "@ValenceLanding/components/UiLibraryPage/components/UiLibrarySidebar/UiLibrarySidebar";

describe("UiLibrarySidebar", () => {
  it("says so when nothing matches", async () => {
    await renderWithRoutes(() => (
      <UiLibrarySidebar groups={[]} selected={null} query="zzz" onQueryChange={vi.fn()} />
    ));

    expect(screen.getByText("Nothing matches that.")).toBeInTheDocument();
  });
});
