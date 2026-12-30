import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SplashScreen } from "./SplashScreen";
import { splashIntro } from "./splashIntro";
import type * as MotionReact from "motion/react";

const motion = vi.hoisted(() => ({ isReduced: false }));

/**
 * Finds the box the name opens out in, around the name itself.
 *
 * @param name - The name shown.
 * @returns The box.
 */
const nameBox = (name: string) => screen.getByText(name).parentElement;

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

  it("shows the name of the instance", () => {
    render(<SplashScreen name="Living Room" />);

    expect(screen.getByText("Living Room")).toBeInTheDocument();
  });

  it("says what is being waited for when it is worth naming", () => {
    render(<SplashScreen label="Preparing your library" />);

    expect(screen.getByRole("status", { name: "Preparing your library" })).toBeInTheDocument();
  });

  it("leaves the mark out where a bar already shows one, so it is not drawn twice", () => {
    render(<SplashScreen label="Loading your library" hasMark={false} />);

    expect(screen.getByRole("status", { name: "Loading your library" })).toBeInTheDocument();
    expect(screen.queryByLabelText("Valence")).not.toBeInTheDocument();
  });

  it("keeps its ground once the mark has been handed on, and only then lets it go", () => {
    const { rerender } = render(<SplashScreen label="Loading" />);

    expect(screen.getByRole("status", { name: "Loading" })).not.toHaveClass("pointer-events-none");

    rerender(<SplashScreen label="Loading" hasMark={false} isLeaving />);

    const ground = screen.getByRole("status", { name: "Loading" });

    expect(ground).toBeInTheDocument();
    expect(ground).toHaveClass("pointer-events-none");
  });

  it("leaves the name in place to fade when the mark is handed on, rather than dropping it", () => {
    const { rerender } = render(<SplashScreen name="Home Cinema" isReady />);

    rerender(<SplashScreen name="Home Cinema" isReady hasMark={false} isLeaving />);

    expect(screen.getByText("Home Cinema")).toBeInTheDocument();
  });

  it("does not raise a mark that animates its own arrival", () => {
    render(<SplashScreen name="Home Cinema" mark={<i data-testid="mark" />} hasOwnEntrance />);

    expect(screen.getByTestId("mark").parentElement).not.toHaveStyle({ opacity: "0" });
  });

  it("sets a display name so devtools can identify it", () => {
    expect(SplashScreen.displayName).toBe("SplashScreen");
  });

  it("shows a still bar rather than a travelling one when less motion was asked for", () => {
    motion.isReduced = true;

    render(<SplashScreen name="Valence" label="Loading" />);

    expect(screen.getByRole("status", { name: "Loading" })).toBeInTheDocument();
  });

  it("keeps a long name on one line inside the screen, a size smaller", () => {
    render(<SplashScreen name="The Morgan Family Home Cinema" />);

    expect(nameBox("The Morgan Family Home Cinema")).toHaveClass(
      "overflow-hidden",
      "whitespace-nowrap",
      "max-w-[calc(100vw-7.5rem)]",
      "text-4xl",
    );
  });

  it("clips the name without an ellipsis while it is still opening", () => {
    render(<SplashScreen name="Valence" />);

    expect(nameBox("Valence")).not.toHaveClass("text-ellipsis");
  });

  it("ends a name too long for the screen in an ellipsis once it is open", async () => {
    motion.isReduced = true;

    render(<SplashScreen name="The Morgan Family Home Cinema" isReady />);

    await waitFor(() => {
      expect(nameBox("The Morgan Family Home Cinema")).toHaveClass("text-ellipsis");
    });
  });

  it("draws a short name at the wordmark’s own size", () => {
    render(<SplashScreen name="Valence" />);

    expect(nameBox("Valence")).toHaveClass("text-6xl");
  });

  it("keeps the space before the name inside the box that opens, so a closed name takes no room", () => {
    render(<SplashScreen name="Valence" />);

    expect(nameBox("Valence")).not.toHaveClass("ps-[0.25em]");
    expect(screen.getByText("Valence")).toHaveClass("ps-[0.25em]");
  });

  it("holds up the mark it is given in place of Valence’s", () => {
    render(<SplashScreen name="Home Cinema" mark={<span>their mark</span>} />);

    expect(screen.getByText("their mark")).toBeInTheDocument();
  });

  it("sets the name in the wordmark face, as the name in the bar is", () => {
    render(<SplashScreen name="Valence" />);

    expect(
      screen.getAllByText("Valence").some((node) => node.closest(".font-wordmark") !== null),
    ).toBe(true);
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
