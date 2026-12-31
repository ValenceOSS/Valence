import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { RailCardRest } from "@ValenceScreens/components/RailCard/components/RailCardRest/RailCardRest";

const MARK = (label: string) => ({
  initial: label.slice(0, 1),
  colour: "#3a8ee8",
  ink: "light" as const,
  label,
});

describe("RailCardRest", () => {
  it("draws a mark for each server it comes from, folding the rest into a count", () => {
    render(
      <RailCardRest
        title="Heat"
        subtitle="1995"
        shape="wide"
        marks={[MARK("From A"), MARK("From B"), MARK("From C"), MARK("From D")]}
        onSelect={vi.fn()}
      />,
    );

    expect(screen.getByRole("img", { name: "From A" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "From B" })).toBeInTheDocument();
    expect(screen.queryByRole("img", { name: "From C" })).not.toBeInTheDocument();
  });

  it("shows how far through it somebody is, and ticks it once watched", () => {
    const { rerender } = render(
      <RailCardRest
        title="Heat"
        subtitle="1995"
        shape="wide"
        watchedFraction={0.4}
        onSelect={vi.fn()}
      />,
    );

    expect(screen.getByRole("progressbar", { name: "Watched" })).toHaveAttribute(
      "aria-valuenow",
      "40",
    );

    rerender(
      <RailCardRest
        title="Heat"
        subtitle="1995"
        shape="wide"
        watchedFraction={1}
        onSelect={vi.fn()}
      />,
    );

    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Watched" })).toBeInTheDocument();
  });

  it("shows a count in the corner, past ninety-nine as ninety-nine and more", () => {
    render(
      <RailCardRest
        title="Heat"
        subtitle="1995"
        shape="poster"
        count={120}
        countLabel="120 episodes left"
        onSelect={vi.fn()}
      />,
    );

    expect(screen.getByRole("img", { name: "120 episodes left" })).toHaveTextContent("99+");
  });

  it("falls back to a mark where the picture will not load", () => {
    const { container } = render(
      <RailCardRest
        title="Heat"
        subtitle="1995"
        shape="poster"
        imageUrl="/gone.jpg"
        onSelect={vi.fn()}
      />,
    );
    const picture = container.querySelector("img");

    if (picture !== null) {
      fireEvent.error(picture);
    }

    expect(container.querySelector('img[src="/gone.jpg"]')).not.toBeInTheDocument();
  });
});
