import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HomeFeatures } from "./HomeFeatures";
import type * as Motion from "motion/react";
import type { FeatureStageProps } from "@ValenceLanding/components/HomePage/components/HomeFeatures/components/FeatureStage/FeatureStage.types";

vi.mock(
  "@ValenceLanding/components/HomePage/components/HomeFeatures/components/FeatureStage/FeatureStage",
  () => ({
    FeatureStage: ({ shown }: FeatureStageProps) => <p>{shown.title} pictured</p>,
  }),
);

vi.mock("motion/react", async (actual) => ({
  ...(await actual<typeof Motion>()),
  useInView: () => true,
}));

/**
 * Stands in for a browser whose window is wide, or is not.
 *
 * @param isWide - Whether it is wide.
 */
const on = (isWide: boolean) => {
  vi.stubGlobal("matchMedia", () => ({
    matches: isWide,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("HomeFeatures", () => {
  it("holds one window where there is room beside the list", () => {
    on(true);
    render(<HomeFeatures />);

    expect(screen.getByText("Films and shows pictured")).toBeInTheDocument();
    expect(screen.getAllByText(/ pictured$/u)).toHaveLength(1);
  });

  it("follows every kind with its window where there is not", () => {
    on(false);
    render(<HomeFeatures />);

    expect(screen.getAllByText(/ pictured$/u)).toHaveLength(7);
  });

  it("lights the first kind of seven", () => {
    render(<HomeFeatures />);

    expect(screen.getByRole("button", { name: "Films and shows" })).toHaveAttribute("aria-current");
    expect(screen.getAllByRole("listitem")).toHaveLength(7);
  });

  it("scrolls to a kind when it is pressed", () => {
    const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    render(<HomeFeatures />);

    fireEvent.click(screen.getByRole("button", { name: "Music" }));

    expect(scrollTo).toHaveBeenCalledTimes(1);
    scrollTo.mockRestore();
  });

  it("sets a display name so devtools can identify it", () => {
    expect(HomeFeatures.displayName).toBe("HomeFeatures");
  });
});
