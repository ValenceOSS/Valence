import { NO_PROFILE_CONTROLS } from "@ValenceContracts/constants/NO_PROFILE_CONTROLS";
import { render, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type * as Motion from "motion/react";
import type { ViewerProfile } from "@ValenceContracts/schemas/ViewerProfile";
import { FaceFlight } from "@ValenceScreens/components/FaceFlight/FaceFlight";
import { DEFAULT_DISCORD_PRESENCE } from "@ValenceContracts/schemas/DiscordPresence";
import { PLUS_JAKARTA_SANS_AS_STORED } from "@ValenceContracts/schemas/LetterFont";

const motion = vi.hoisted((): { isReduced: boolean; moves: Record<string, number>[] } => ({
  isReduced: false,
  moves: [],
}));

vi.mock("motion/react", async (original) => {
  const real = await original<typeof Motion>();

  return {
    ...real,
    useReducedMotionConfig: () => motion.isReduced,
    useAnimate: () => {
      const scope = { current: null, animations: [] };

      return [
        scope,
        (
          what: Element | number,
          to: Record<string, number> | number,
          options?: { onUpdate?: (now: number) => void },
        ) => {
          if (typeof what === "number" && typeof to === "number") {
            options?.onUpdate?.(to);
          } else if (typeof to !== "number") {
            motion.moves.push(to);
          }

          return Promise.resolve();
        },
      ];
    },
  };
});

const PROFILE: ViewerProfile = {
  id: "00000000-0000-4000-8000-000000000001",
  name: "Marques",
  colour: "#3a8ee8",
  avatar: { kind: "initial", font: PLUS_JAKARTA_SANS_AS_STORED },
  askStillWatchingAfter: 4,
  showsWhatIamWatching: false,
  discordPresence: DEFAULT_DISCORD_PRESENCE,
  prefersBestCopy: false,
  showsSeasonalRows: true,
  skipsIntros: false,
  showsOnScreen: true,
  language: null,
  isOwner: true,
  hasPin: false,
  ...NO_PROFILE_CONTROLS,
  mayRequest: true,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

const AT = { x: 100, y: 200, width: 160, height: 160 };

afterEach(() => {
  motion.isReduced = false;
  motion.moves = [];
  document.body.innerHTML = "";
  delete document.documentElement.dataset["faceArriving"];
});

describe("FaceFlight", () => {
  it("draws the face where it was on the way in", () => {
    const { container } = render(<FaceFlight profile={PROFILE} at={AT} onLanded={vi.fn()} />);

    expect(container.firstElementChild).toHaveStyle({ left: "100px", top: "200px" });
  });

  it("lifts and rounds the face, then springs it into the place the bar drew", async () => {
    const place = document.createElement("span");

    place.dataset["faceLands"] = "";
    place.getBoundingClientRect = () => DOMRect.fromRect({ x: 900, y: 12, width: 32, height: 32 });
    document.body.append(place);

    const onLanded = vi.fn();

    const { container } = render(<FaceFlight profile={PROFILE} at={AT} onLanded={onLanded} />);

    await waitFor(() => {
      expect(onLanded).toHaveBeenCalled();
    });

    expect(motion.moves[0]).toMatchObject({ borderRadius: 80 });
    expect(container.firstElementChild).toHaveStyle({
      transform: "translate(736px, -252px) scale(0.2)",
    });
    expect(document.documentElement.dataset["faceArriving"]).toBeUndefined();
  });

  it("waits for a place still sliding into view to stop before springing to it", async () => {
    const place = document.createElement("span");
    const slides = [500, 300, 120, 100];
    let looked = 0;

    place.dataset["faceLands"] = "";
    place.getBoundingClientRect = () => {
      const y = slides[Math.min(looked, slides.length - 1)] ?? 100;

      looked += 1;

      return DOMRect.fromRect({ x: 100, y, width: 160, height: 160 });
    };
    document.body.append(place);

    const onLanded = vi.fn();

    const { container } = render(<FaceFlight profile={PROFILE} at={AT} onLanded={onLanded} />);

    await waitFor(() => {
      expect(onLanded).toHaveBeenCalled();
    });

    expect(container.firstElementChild).toHaveStyle({
      transform: "translate(0px, -100px) scale(1)",
    });
  });

  it("follows its place should it shift while the face is on its way", async () => {
    const place = document.createElement("span");
    let looked = 0;

    place.dataset["faceLands"] = "";
    place.getBoundingClientRect = () => {
      looked += 1;

      return DOMRect.fromRect({ x: looked > 2 ? 860 : 900, y: 12, width: 32, height: 32 });
    };
    document.body.append(place);

    const onLanded = vi.fn();
    const { container } = render(<FaceFlight profile={PROFILE} at={AT} onLanded={onLanded} />);

    await waitFor(() => {
      expect(onLanded).toHaveBeenCalled();
    });

    expect(container.firstElementChild).toHaveStyle({
      transform: "translate(696px, -252px) scale(0.2)",
    });
  });

  it("says the face is in the air while it flies, so the bar hides its own", () => {
    render(<FaceFlight profile={PROFILE} at={AT} onLanded={vi.fn()} />);

    expect(document.documentElement.dataset["faceArriving"]).toBe("true");
  });

  it("lands at once for somebody who asked for less movement", () => {
    motion.isReduced = true;

    const onLanded = vi.fn();

    render(<FaceFlight profile={PROFILE} at={AT} onLanded={onLanded} />);

    expect(onLanded).toHaveBeenCalled();
    expect(motion.moves).toEqual([]);
  });

  it("sets a display name so devtools can identify it", () => {
    expect(FaceFlight.displayName).toBe("FaceFlight");
  });
});
