import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { someStats } from "@ValenceMetrics/testing/someStats";
import { StatsDashboard } from "@ValenceMetrics/components/StatsDashboard/StatsDashboard";

const DOWNLOADS = {
  isKnown: true,
  total: 12345,
  releases: [
    { tag: "v1.7.0", downloads: 65, publishedAt: "2026-10-01T00:00:00Z" },
    { tag: "v1.6.0", downloads: 40, publishedAt: "2026-09-01T00:00:00Z" },
  ],
};

describe("StatsDashboard", () => {
  it("leads with the active servers and the downloads", () => {
    render(<StatsDashboard stats={someStats()} downloads={DOWNLOADS} />);

    expect(screen.getByRole("heading", { name: "Active servers" })).toBeInTheDocument();
    expect(screen.getByText("80")).toBeInTheDocument();
    expect(screen.getByText("12,345")).toBeInTheDocument();
    expect(screen.getByRole("list", { name: "Downloads by release" })).toHaveTextContent("v1.6.0");
  });

  it("names the latest release large, with how often it was downloaded beneath", () => {
    render(<StatsDashboard stats={someStats()} downloads={DOWNLOADS} />);

    const tile = screen.getByText("65 downloads").closest("div");

    expect(tile).toHaveTextContent("v1.7.0");
    expect(screen.getByText("65 downloads")).toBeInTheDocument();
  });

  it("says one download in the singular", () => {
    render(
      <StatsDashboard
        stats={someStats()}
        downloads={{
          isKnown: true,
          total: 1,
          releases: [{ tag: "v1.7.0", downloads: 1, publishedAt: "2026-10-01T00:00:00Z" }],
        }}
      />,
    );

    expect(screen.getByText("1 download")).toBeInTheDocument();
  });

  it("shows only the count until there are enough servers to hide each one in", () => {
    render(<StatsDashboard stats={someStats({ isEnoughToShow: false })} downloads={DOWNLOADS} />);

    expect(screen.getByText("Not enough reports yet")).toBeInTheDocument();
    expect(screen.queryByRole("list", { name: "Version" })).not.toBeInTheDocument();
  });

  it("says the downloads are not known where GitHub could not be asked", () => {
    render(
      <StatsDashboard stats={someStats()} downloads={{ isKnown: false, total: 0, releases: [] }} />,
    );

    expect(screen.getAllByText("–")).toHaveLength(2);
    expect(screen.getByText("GitHub could not be asked just now.")).toBeInTheDocument();
  });
});
