import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CacheBreakdown } from "@ValenceScreens/components/AdminArea/components/CacheBreakdown/CacheBreakdown";

const CACHE = {
  previews: { count: 12, bytes: 3 * 1024 ** 3 },
  trickplay: { count: 12, bytes: 500 * 1024 ** 2 },
  sessions: { count: 1, bytes: 40 * 1024 ** 2 },
  atMs: Date.now(),
};

describe("CacheBreakdown", () => {
  it("shows what each kind of artefact costs", () => {
    render(
      <CacheBreakdown
        cache={CACHE}
        artwork={{ count: 40, bytes: 1024, atMs: Date.now() }}
        liveSessions={1}
        library={null}
      />,
    );

    expect(screen.getByRole("button", { name: /Preview clips/ })).toHaveTextContent("3.0 GB");
    expect(screen.getByText("12 clips")).toBeInTheDocument();
  });

  it("explains a figure an operator would not guess once it is pointed at", () => {
    render(<CacheBreakdown cache={CACHE} artwork={null} liveSessions={1} library={null} />);

    fireEvent.pointerEnter(screen.getByRole("button", { name: /Transcode sessions/ }));

    expect(screen.getByText(/are transcoded, and the result is saved/)).toBeInTheDocument();
  });
  it("splits the total in one bar, each kind listed with its size", () => {
    render(<CacheBreakdown cache={CACHE} artwork={null} liveSessions={1} library={null} />);

    expect(
      screen.getByRole("list", { name: "How the files Valence keeps are split between each kind" }),
    ).toBeInTheDocument();
    expect(screen.getByText("3.5 GB")).toBeInTheDocument();
  });
});
