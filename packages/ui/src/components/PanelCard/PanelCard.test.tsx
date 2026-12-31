import { render, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PanelCard } from "@ValenceUI/PanelCard";

describe("PanelCard", () => {
  it("draws no heading where the page above already names the block", () => {
    render(
      <PanelCard>
        <p>Films</p>
      </PanelCard>,
    );

    expect(screen.queryByRole("heading")).toBeNull();
    expect(screen.getByText("Films").closest("section")).not.toHaveAttribute("aria-labelledby");
  });

  it("says beside its name when what it shows is being checked against the server", () => {
    render(
      <PanelCard title="Media" freshness={{ isChecking: true, couldNotCheck: false }}>
        <p>Films</p>
      </PanelCard>,
    );

    const strip = screen.getByRole("heading", { name: "Media" }).closest("header");

    expect(within(strip ?? document.body).getByText("Checking for changes")).toBeInTheDocument();
  });

  it("rises in as it arrives, rather than being there at once", async () => {
    render(
      <PanelCard title="Storage">
        <p>Inside</p>
      </PanelCard>,
    );

    const card = screen.getByText("Inside").closest("section");

    expect(card).not.toBeVisible();

    await waitFor(() => {
      expect(card).toBeVisible();
    });
  });
});
