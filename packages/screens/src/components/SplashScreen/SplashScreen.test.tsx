import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SplashScreen } from "@ValenceScreens/components/SplashScreen/SplashScreen";
import { splashIntro } from "@ValenceScreens/components/SplashScreen/splashIntro";
import type * as MotionReact from "motion/react";
import { letItSettle } from "@ValenceScreens/testing/letItSettle";

const motion = vi.hoisted(() => ({ isReduced: false }));

vi.mock("motion/react", async () => ({
  ...(await vi.importActual<typeof MotionReact>("motion/react")),
  useReducedMotion: () => motion.isReduced,
  useReducedMotionConfig: () => motion.isReduced,
}));

afterEach(() => {
  motion.isReduced = false;
  splashIntro.startedAt = null;
});

describe("SplashScreen", () => {
  it("says something is happening, for anyone who cannot see the bar", () => {
    render(<SplashScreen />);

    expect(screen.getByRole("status", { name: "Loading" })).toHaveAttribute("aria-busy", "true");
  });

  it("keeps its ground once the mark has been handed on, and only then lets it go", async () => {
    const { rerender } = render(<SplashScreen label="Loading" />);

    expect(screen.getByRole("status", { name: "Loading" })).not.toHaveClass("pointer-events-none");

    rerender(<SplashScreen label="Loading" hasMark={false} isLeaving />);
    await letItSettle();

    const ground = screen.getByRole("status", { name: "Loading" });

    expect(ground).toBeInTheDocument();
    expect(ground).toHaveClass("pointer-events-none");
  });

  it("holds the mark a moment, then steps it aside for a failure it is given to draw in its place", async () => {
    render(
      <SplashScreen
        name="Valence"
        failure={{ title: "Page not found", detail: "It may have moved." }}
        failureView={<p>Drawn failure</p>}
        mark={<span>Our mark</span>}
      />,
    );

    expect(screen.getByText("Our mark")).toBeInTheDocument();
    expect(await screen.findByText("Drawn failure")).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.queryByText("Our mark")).not.toBeInTheDocument();
    });
  });

  it("brings the mark back while it tries again", () => {
    render(
      <SplashScreen
        name="Valence"
        failure={{ title: "Page not found", detail: "It may have moved." }}
        failureView={<p>Drawn failure</p>}
        isTryingAgain
        mark={<span>Our mark</span>}
      />,
    );

    expect(screen.getByText("Our mark")).toBeInTheDocument();
  });

  it("steps a waiting splash screen out for one saying a failure, which carries on in its place", () => {
    render(
      <>
        <SplashScreen name="Valence" label="Waiting" mark={<span>Waiting mark</span>} />
        <SplashScreen
          name="Valence"
          label="Failing"
          failure={{ title: "Page not found", detail: "It may have moved." }}
          failureView={<p>Drawn failure</p>}
          mark={<span>Failing mark</span>}
        />
      </>,
    );

    expect(screen.queryByText("Waiting mark")).not.toBeInTheDocument();
    expect(screen.getByText("Failing mark")).toBeInTheDocument();
  });
});
